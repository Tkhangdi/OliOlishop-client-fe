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
import { CartService } from '../../../../shared/data-access/api/cart.service';
import {
  CartResponse,
  CartItem,
} from '../../../../shared/data-access/model/cart.model';
import { CartPreviewService } from '../../../../shared/data-access/service/cart-preview.service';
import { AuthService } from '../../../../shared/data-access/api/auth.service';
import { ProductService } from '../../../../shared/data-access/api/product.service';
import { environment } from '../../../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil, distinctUntilChanged } from 'rxjs/operators';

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
  ) {
    console.log('🎯 CartPreviewComponent constructor - isOpen:', this.isOpen);
  }

  ngOnInit(): void {
    // Subscribe to state changes for rendering the panel
    // Use distinctUntilChanged to only trigger when state actually changes
    this.cartPreviewService.isOpen$
      .pipe(distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(isOpen => {
        console.log('🎯 Cart preview isOpen changed to:', isOpen);
        this.isOpen = isOpen;
        console.log('🎯 this.isOpen is now:', this.isOpen);
        this.cdr.markForCheck(); // Manually trigger change detection
        // Load cart when opening
        if (isOpen) {
          console.log('📖 isOpen is true, loading cart...');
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
    console.log('🔄 Loading cart...');

    const isLoggedIn = this.authService.isAuthenticated();
    console.log('🔐 isLoggedIn:', isLoggedIn);

    if (!isLoggedIn) {
      // Show local cart for unauthenticated users
      console.log('📱 Showing local cart...');
      this.loadLocalCart();
      return;
    }

    // Check if we need to sync local cart to server
    const localCartItems = this.cartService.getLocalCartItems();
    if (localCartItems.length > 0) {
      console.log('🔄 Syncing local cart to server...');
      this.cartService
        .syncLocalCartToServer()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            console.log('✅ Local cart synced, loading server cart...');
            this.loadServerCart();
          },
          error: (error: any) => {
            console.error('❌ Error syncing local cart:', error);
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
      console.log('📱 Local cart items:', localItems);
      console.log(
        '📱 localStorage raw:',
        localStorage.getItem('local_cart_items')
      );

      if (localItems && localItems.length > 0) {
        // Convert local items to CartResponse format
        let totalAmount = 0;
        let totalQuantity = 0;

        localItems.forEach((item, index) => {
          console.log(`📱 Item ${index}:`, item);
          console.log(`📱 Item ${index} price:`, item.price);
          console.log(`📱 Item ${index} quantity:`, item.quantity);
          console.log(
            `📱 Item ${index} totalPrice before calc:`,
            item.totalPrice
          );

          // Ensure totalPrice is calculated correctly
          item.totalPrice = (item.price || 0) * (item.quantity || 1);
          console.log(
            `📱 Item ${index} totalPrice after calc:`,
            item.totalPrice
          );

          totalAmount += item.totalPrice || 0;
          totalQuantity += item.quantity || 0;
        });

        console.log('📱 Total amount:', totalAmount);
        console.log('📱 Total quantity:', totalQuantity);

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
          console.log(
            '💾 Saved initial quantity for local item',
            cartItemId,
            ':',
            item.quantity
          );
        });

        this.cdr.markForCheck();
        console.log('📦 Local cart data set:', this.cartData);
      } else {
        this.cartData = {
          cartItems: [],
          distinctProductCount: 0,
          totalAmount: 0,
          totalQuantity: 0,
        };
        this.cdr.markForCheck();
      }
      this.loading = false;
      this.cdr.markForCheck();
    } catch (error) {
      console.error('❌ Error loading local cart:', error);
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  private loadServerCart(): void {
    this.cartService
      .getCart()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Cart loaded:', response);
          if (response.code === 1000 && response.result) {
            // Assign directly without deep copy
            this.cartData = response.result;

            // Save initial quantities from API response
            if (this.cartData && this.cartData.cartItems) {
              this.cartData.cartItems.forEach((item: CartItem) => {
                const cartItemId = item.cartItemId || item.id;
                this.quantityBeforeEdit.set(cartItemId, item.quantity);
                console.log(
                  '💾 Saved initial quantity for item',
                  cartItemId,
                  ':',
                  item.quantity
                );
              });
            }

            this.cdr.markForCheck();
            console.log('📦 Cart data set:', this.cartData);
            console.log('📦 Items count:', this.cartData?.cartItems?.length);
            if (
              this.cartData &&
              this.cartData.cartItems &&
              this.cartData.cartItems.length > 0
            ) {
              console.log('📦 First item:', this.cartData.cartItems[0]);
            }
          }
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (error: any) => {
          console.error('❌ Error loading cart:', error);
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  updateItemQuantity(item: any, quantity: number): void {
    console.log('📝 updateItemQuantity called');
    console.log('📝 item.cartItemId:', item.cartItemId);
    console.log('📝 item.id:', item.id);
    console.log('📝 new quantity:', quantity);

    if (quantity <= 0) {
      console.log('📝 quantity <= 0, removing item');
      this.removeItem(item.cartItemId || item.id);
      return;
    }

    const isLoggedIn = this.authService.isAuthenticated();
    const cartItemId = item.cartItemId || item.id;
    // Get old quantity from map
    const oldQuantity =
      this.quantityBeforeEdit.get(cartItemId) || item.quantity;

    if (!isLoggedIn) {
      // Update local cart
      console.log('📱 Updating local cart...');
      this.cartService.updateLocalCartItem(String(cartItemId), quantity);
      item.quantity = quantity;
      item.totalPrice = item.price * quantity;
      this.quantityBeforeEdit.set(cartItemId, quantity);
      this.loadLocalCart();
      this.message.success('Cập nhật số lượng thành công!');
      return;
    }

    // For server cart, check stock before updating
    const skuId = item.productSkuId;
    console.log('📝 Checking stock for SKU:', skuId);

    // Check if we have cached stock info
    if (this.skuStockCache.has(skuId)) {
      const stock = this.skuStockCache.get(skuId)!;
      console.log('📝 Cached stock for SKU:', stock);
      if (quantity > stock) {
        console.log('❌ Quantity exceeds stock, reverting...');
        this.message.error(`Không đủ hàng. Chỉ còn lại ${stock} sản phẩm`);
        item.quantity = oldQuantity; // Revert to old quantity
        this.cdr.markForCheck();
        return; // Don't update
      }
      // Continue with update if stock is OK
      this.performQuantityUpdate(item, quantity, oldQuantity, cartItemId);
    } else {
      // Fetch product detail to get stock info
      console.log('📝 Fetching product detail to check stock...');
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
              console.log('📝 Fetched stock for SKU', skuId, ':', stock);

              // Check if quantity exceeds stock
              if (quantity > stock) {
                console.log('❌ Quantity exceeds stock, reverting...');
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
            console.error('❌ Error fetching product details:', error);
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
    console.log('📝 oldQuantity:', oldQuantity, 'newQuantity:', quantity);
    console.log('📝 delta:', delta, '(', quantity, '-', oldQuantity, ')');

    // If no change, don't call API
    if (delta === 0) {
      console.log('📝 No change in quantity, skipping update');
      return;
    }

    // Send delta to API (positive = add, negative = reduce)
    this.cartService
      .updateCartItem(String(cartItemId), delta)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ updateCartItem response:', response);
          console.log('✅ Response code:', response.code);
          if (response.code === 1000) {
            console.log('✅ Update successful');
            // Update local item with NEW quantity (not delta)
            item.quantity = quantity;
            item.totalPrice = item.price * quantity;
            this.quantityBeforeEdit.set(cartItemId, quantity); // Update map for future changes
            this.message.success('Cập nhật số lượng thành công!');
            this.cdr.markForCheck();
            console.log('✅ UI updated with new quantity:', quantity);
          } else {
            console.error('❌ Response code is not 1000');
            // Revert quantity if failed
            item.quantity = oldQuantity;
            this.message.error('Cập nhật thất bại!');
            this.cdr.markForCheck();
          }
        },
        error: (error: any) => {
          console.error('❌ Error updating quantity:', error);
          console.error('❌ Error status:', error.status);
          console.error('❌ Error URL:', error.url);
          // Revert quantity if failed
          item.quantity = oldQuantity;
          this.message.error('Lỗi cập nhật số lượng!');
          this.cdr.markForCheck();
        },
      });
  }

  removeItem(itemId: string | number): void {
    console.log('🗑️ Removing item:', itemId);
    console.log('🗑️ itemId type:', typeof itemId);
    console.log('🗑️ Converting to string:', String(itemId));

    const isLoggedIn = this.authService.isAuthenticated();
    const idToDelete = String(itemId);

    if (!isLoggedIn) {
      // Remove from local cart
      console.log('📱 Removing from local cart...');
      this.cartService.removeFromLocalCart(idToDelete);
      this.loadLocalCart();
      this.message.success('Đã xóa khỏi giỏ hàng!');
      return;
    }

    // Remove from server cart
    this.cartService
      .removeFromCart(idToDelete)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Item removed response:', response);
          console.log('✅ Response code:', response.code);
          if (response.code === 1000) {
            console.log('✅ Removal successful, reloading cart...');
            // Reload cart data to sync
            this.loadCart();
          } else {
            console.error('❌ Response code is not 1000');
          }
        },
        error: (error: any) => {
          console.error('❌ Error removing item:', error);
          console.error('❌ Error status:', error.status);
          console.error('❌ Error URL:', error.url);
          console.error('❌ Full error:', error);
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
