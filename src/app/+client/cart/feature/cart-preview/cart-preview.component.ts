import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CartService } from '../../data-access/api/cart.service';
import { CartResponse, CartItem } from '../../data-access/model/cart.model';
import { CartPreviewService } from '../../../../shared/data-access/service/cart-preview.service';
import { AuthService } from '../../../+auth/data-access/api/auth.service';
import { ProductService } from '../../../product/data-access/api/product.service';
import { environment } from '../../../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil, distinctUntilChanged, finalize } from 'rxjs/operators';

@Component({
  selector: 'app-cart-preview',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzDividerModule,
    NzEmptyModule,
    NzSpinModule,
    NzInputNumberModule,
  ],
  templateUrl: './cart-preview.component.html',
  styleUrl: './cart-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPreviewComponent implements OnInit, OnDestroy {
  isOpen = false;
  loading = false;
  cartData: CartResponse | null = null;
  itemLoadingMap: Map<string | number, boolean> = new Map(); // Track loading state per item
  private destroy$ = new Subject<void>();
  private quantityBeforeEdit: Map<string | number, number> = new Map();
  private skuStockCache: Map<string, number> = new Map(); // Cache for SKU stocks
  private message = inject(NzMessageService);
  private authService = inject(AuthService);

  constructor(
    private cartService: CartService,
    private cartPreviewService: CartPreviewService,
    private productService: ProductService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Subscribe to state changes for rendering the panel
    // Use distinctUntilChanged to only trigger when state actually changes
    this.cartPreviewService.isOpen$
      .pipe(distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(isOpen => {
        this.isOpen = isOpen;
        this.cdr.markForCheck(); // Manually trigger change detection
        // Load cart when opening
        if (isOpen) {
          this.loadCart();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  closePreview(): void {
    this.cartPreviewService.closePreview();
  }

  loadCart(): void {
    this.loading = true;
    this.cdr.markForCheck();

    const isLoggedIn = this.authService.isAuthenticated();

    if (!isLoggedIn) {
      // Show local cart for unauthenticated users
      this.loadLocalCart();
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    // Check if we need to sync local cart to server
    const localCartItems = this.cartService.getLocalCartItems();
    if (localCartItems.length > 0) {
      this.cartService
        .syncLocalCartToServer()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadServerCart();
            this.cartPreviewService.refreshCart();
          },
          error: (error: any) => {
            this.message.error('Lỗi đồng bộ giỏ hàng');
            this.loading = false;
            this.cdr.markForCheck();
          },
        });
    } else {
      this.loadServerCart();
    }
  }

  private loadLocalCart(): void {
    try {
      const localItems = this.cartService.getLocalCartItems();

      if (localItems && localItems.length > 0) {
        // Convert local items to CartResponse format
        let totalAmount = 0;
        let totalQuantity = 0;

        localItems.forEach((item, index) => {
          // Ensure totalPrice is calculated correctly
          item.totalPrice = (item.price || 0) * (item.quantity || 1);

          totalAmount += item.totalPrice || 0;
          totalQuantity += item.quantity || 0;
        });

        this.cartData = {
          cartItems: localItems,
          distinctProductCount: localItems.length,
          totalAmount,
          totalQuantity,
        };

        // Save initial quantities
        localItems.forEach(item => {
          const cartItemId = item.id;
          this.quantityBeforeEdit.set(cartItemId, item.quantity);
        });

        this.cdr.markForCheck();
      } else {
        this.cartData = {
          cartItems: [],
          distinctProductCount: 0,
          totalAmount: 0,
          totalQuantity: 0,
        };
        this.cdr.markForCheck();
      }
    } catch (error) {
      this.cartData = {
        cartItems: [],
        distinctProductCount: 0,
        totalAmount: 0,
        totalQuantity: 0,
      };
      this.cdr.markForCheck();
    }
  }

  private loadServerCart(): void {
    this.cartService
      .getCart()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000 && response.result) {
            // Assign directly without deep copy
            this.cartData = response.result;

            // Save initial quantities from API response
            if (this.cartData && this.cartData.cartItems) {
              this.cartData.cartItems.forEach((item: CartItem) => {
                const cartItemId = item.cartItemId || item.id;
                this.quantityBeforeEdit.set(cartItemId, item.quantity);
              });
            }

            this.loading = false;
            this.cdr.markForCheck();
            this.cartPreviewService.refreshCart();
          } else if (response.code === 3016 || response.status === 404) {
            // Handle empty cart case (code 3016 = cart empty, status 404 = not found)
            this.cartData = {
              cartItems: [],
              distinctProductCount: 0,
              totalAmount: 0,
              totalQuantity: 0,
            };
            this.loading = false;
            this.cdr.markForCheck();
            this.cartPreviewService.refreshCart();
          } else {
            // Handle other non-success cases
            this.cartData = {
              cartItems: [],
              distinctProductCount: 0,
              totalAmount: 0,
              totalQuantity: 0,
            };
            this.loading = false;
            this.cdr.markForCheck();
          }
        },
        error: (error: any) => {
          this.cartData = {
            cartItems: [],
            distinctProductCount: 0,
            totalAmount: 0,
            totalQuantity: 0,
          };
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  updateItemQuantity(item: any, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(item.cartItemId || item.id);
      return;
    }

    // Check maximum quantity per item (20)
    if (quantity > 20) {
      this.message.error('Tối đa 20 sản phẩm cho một mặt hàng');
      item.quantity = 20;
      this.cdr.markForCheck();
      return;
    }

    const isLoggedIn = this.authService.isAuthenticated();
    const cartItemId = item.cartItemId || item.id;
    // Get old quantity from map
    const oldQuantity =
      this.quantityBeforeEdit.get(cartItemId) || item.quantity;

    if (!isLoggedIn) {
      // Update local cart
      this.cartService.updateLocalCartItem(String(cartItemId), quantity);
      item.quantity = quantity;
      item.totalPrice = item.price * quantity;
      this.quantityBeforeEdit.set(cartItemId, quantity);
      this.loadLocalCart();
      this.cartPreviewService.refreshCart();
      this.message.success('Cập nhật số lượng thành công!');
      this.cartPreviewService.refreshCart();
      return;
    }

    // For server cart, check stock before updating
    const skuId = item.productSkuId;

    // Check if we have cached stock info
    if (this.skuStockCache.has(skuId)) {
      const stock = this.skuStockCache.get(skuId)!;
      if (quantity > stock) {
        this.message.error(`Không đủ hàng. Chỉ còn lại ${stock} sản phẩm`);
        item.quantity = oldQuantity; // Revert to old quantity
        this.cdr.markForCheck();
        return; // Don't update
      }
      // Continue with update if stock is OK
      this.performQuantityUpdate(item, quantity, oldQuantity, cartItemId);
    } else {
      // Fetch product detail to get stock info
      this.productService
        .getProductDetail(item.productSpuId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            if (response.code === 1000 && response.result) {
              const product = response.result;
              // Find SKU and get its stock
              const sku = product.skus?.find((s: any) => s.id === skuId);
              const stock = sku
                ? sku.skuStock !== undefined
                  ? sku.skuStock
                  : sku.stock || 0
                : 0;

              // Cache the stock
              this.skuStockCache.set(skuId, stock);

              // Check if quantity exceeds stock
              if (quantity > stock) {
                this.message.error(
                  `Không đủ hàng. Chỉ còn lại ${stock} sản phẩm`
                );
                item.quantity = oldQuantity; // Revert to old quantity
                this.cdr.markForCheck();
                return;
              }

              // Continue with update if stock is OK
              this.performQuantityUpdate(
                item,
                quantity,
                oldQuantity,
                cartItemId
              );
            }
          },
          error: (error: any) => {
            // Don't allow update if we can't verify stock
            this.message.error('Lỗi kiểm tra số lượng tồn. Vui lòng thử lại');
            item.quantity = oldQuantity; // Revert to old quantity
            this.cdr.markForCheck();
          },
        });
      return; // Exit early, performQuantityUpdate will be called in async callback
    }
  }

  private performQuantityUpdate(
    item: any,
    quantity: number,
    oldQuantity: number,
    cartItemId: string | number
  ): void {
    // Calculate delta (change amount): new - old
    const delta = quantity - oldQuantity;

    // If no change, don't call API
    if (delta === 0) {
      return;
    }

    // Set loading state for this item to prevent concurrent updates
    this.itemLoadingMap.set(cartItemId, true);
    this.cdr.markForCheck();

    // Send delta to API (positive = add, negative = reduce)
    this.cartService
      .updateCartItem(String(cartItemId), delta)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          // Always clear loading state when request completes
          this.itemLoadingMap.delete(cartItemId);
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000) {
            // Update local item with NEW quantity (not delta)
            item.quantity = quantity;
            item.totalPrice = item.price * quantity;
            this.quantityBeforeEdit.set(cartItemId, quantity); // Update map for future changes
            this.message.success('Cập nhật số lượng thành công!');
          } else {
            // Revert quantity if failed
            item.quantity = oldQuantity;
            this.message.error('Cập nhật thất bại!');
          }
        },
        error: (error: any) => {
          // Revert quantity if failed
          item.quantity = oldQuantity;
          this.message.error('Lỗi cập nhật số lượng!');
        },
      });
  }

  removeItem(itemId: string | number): void {
    const isLoggedIn = this.authService.isAuthenticated();
    const idToDelete = String(itemId);

    if (!isLoggedIn) {
      // Remove from local cart
      this.cartService.removeFromLocalCart(idToDelete);
      this.loadLocalCart();
      this.cartPreviewService.refreshCart();
      this.message.success('Đã xóa khỏi giỏ hàng!');
      return;
    }

    // Remove from server cart
    this.cartService
      .removeFromCart(idToDelete)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000 || response.code === 3016) {
            // Success or cart becomes empty after removal
            this.loadCart();
            this.cartPreviewService.refreshCart();
            this.message.success('Đã xóa khỏi giỏ hàng!');
          } else {
            this.message.error('Xóa thất bại!');
          }
        },
        error: (error: any) => {
          this.message.error('Lỗi xóa sản phẩm!');
        },
      });
  }

  onViewCart(): void {
    this.closePreview();
    // Add small delay to ensure preview closes before navigation
    setTimeout(() => {
      this.router.navigate(['/cart']);
    }, 100);
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }
}
