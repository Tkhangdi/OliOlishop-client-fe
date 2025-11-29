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
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CartService } from './data-access/api/cart.service';
import { CartItem, CartResponse } from './data-access/model/cart.model';
import { ProductService } from '../product/data-access/api/product.service';
import { AuthService } from '../+auth/data-access/api/auth.service';
import { environment } from '../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';
import { CartPreviewService } from '../../shared/data-access/service/cart-preview.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCheckboxModule,
    NzTableModule,
    NzEmptyModule,
    NzSpinModule,
    NzDividerModule,
    NzIconModule,
    NzModalModule,
  ],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host ::ng-deep .out-of-stock-modal .ant-modal {
        border-radius: 0 !important;
      }

      :host ::ng-deep .out-of-stock-modal .ant-modal-content {
        border-radius: 0 !important;
      }

      :host ::ng-deep .out-of-stock-modal .ant-btn-primary {
        background-color: #ff4d4f !important;
        border-color: #ff4d4f !important;
      }

      :host ::ng-deep .out-of-stock-modal .ant-btn-primary:hover {
        background-color: #ff7875 !important;
        border-color: #ff7875 !important;
      }
    `,
  ],
})
export class CartComponent implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  selectedItems: Set<string> = new Set();
  loading = false;
  itemLoadingMap: Map<string | number, boolean> = new Map(); // Track loading state per item
  totalPrice = 0;
  totalQuantity = 0;
  private destroy$ = new Subject<void>();
  private quantityBeforeEdit: Map<string | number, number> = new Map();
  private skuStockCache: Map<string, number> = new Map(); // Cache for SKU stocks
  private message = inject(NzMessageService);
  private modal = inject(NzModalService);
  private authService = inject(AuthService);
  private cartPreviewService = inject(CartPreviewService);
  qtyInputFocus: Set<string | number> = new Set(); // Track which qty inputs are focused

  constructor(
    private cartService: CartService,
    private productService: ProductService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCart();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCart(): void {
    this.loading = true;

    const isLoggedIn = this.authService.isAuthenticated();

    if (!isLoggedIn) {
      // Show local cart for unauthenticated users
      this.loadLocalCart();
      return;
    }

    // Load server cart for authenticated users
    this.cartService
      .getCart()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000 && response.result) {
            // Assign directly without deep copy
            this.cartItems = response.result.cartItems || [];

            // Save initial quantities from API response
            this.cartItems.forEach(item => {
              const cartItemId = item.cartItemId || item.id;
              this.quantityBeforeEdit.set(cartItemId, item.quantity);
            });

            if (this.cartItems.length > 0) {
            }
            this.updateTotal();
          } else {
          }
          this.loading = false;
          this.cdr.markForCheck(); // Trigger change detection
        },
        error: (error: any) => {
          this.loading = false;
        },
      });
  }

  private loadLocalCart(): void {
    try {
      const localItems = this.cartService.getLocalCartItems();

      if (localItems && localItems.length > 0) {
        // Recalculate totalPrice for each item to ensure correctness
        localItems.forEach(item => {
          item.totalPrice = (item.price || 0) * (item.quantity || 1);
        });
        this.cartItems = localItems;

        // Save initial quantities
        localItems.forEach(item => {
          const cartItemId = item.id;
          this.quantityBeforeEdit.set(cartItemId, item.quantity);
        });

        this.updateTotal();
        this.cdr.markForCheck();
      } else {
        this.cartItems = [];
        this.cdr.markForCheck();
      }
      this.loading = false;
      this.cdr.markForCheck();
    } catch (error) {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  updateQuantity(item: CartItem, quantity: number): void {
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
    // Get old quantity from map, if not found use current item.quantity
    const oldQuantity =
      this.quantityBeforeEdit.get(cartItemId) || item.quantity;

    // Check stock before updating
    const skuId = item.productSkuId;

    // Check if we have cached stock info
    if (this.skuStockCache.has(skuId)) {
      const stock = this.skuStockCache.get(skuId)!;
      if (quantity > stock) {
        this.message.error(`Không đủ hàng. Chỉ còn lại ${stock} sản phẩm`);
        item.quantity = oldQuantity; // Revert to old quantity
        this.cdr.markForCheck();
        return;
      }
      // Continue with update if stock is OK
      this.performQuantityUpdate(
        item,
        quantity,
        oldQuantity,
        isLoggedIn,
        cartItemId
      );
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
                isLoggedIn,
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

  /**
   * Decrease quantity by 1 (with same logic as updateQuantity)
   */
  decreaseQuantity(item: CartItem): void {
    const currentQty = Number(item.quantity) || 1;
    const newQuantity = Math.max(1, currentQty - 1);
    this.updateQuantity(item, newQuantity);
  }

  /**
   * Increase quantity by 1 (with same logic as updateQuantity)
   */
  increaseQuantity(item: CartItem): void {
    const currentQty = Number(item.quantity) || 1;
    const newQuantity = currentQty + 1;
    this.updateQuantity(item, newQuantity);
  }

  /**
   * Handle quantity input blur - validate and update
   */
  onQuantityInputBlur(item: CartItem): void {
    const cartItemId = item.cartItemId || item.id;

    // Parse to number
    const parsedQty = Number(item.quantity) || 1;
    item.quantity = parsedQty;

    // Validate quantity
    if (parsedQty < 1) {
      item.quantity = this.quantityBeforeEdit.get(cartItemId) || 1;
      this.cdr.markForCheck();
      return;
    }

    // If quantity is same as before, don't update
    const oldQuantity =
      this.quantityBeforeEdit.get(cartItemId) || item.quantity;
    if (parsedQty === oldQuantity) {
      return;
    }

    // Update quantity
    this.updateQuantity(item, parsedQty);
    this.qtyInputFocus.delete(cartItemId);
  }

  /**
   * Handle quantity input focus
   */
  onQuantityInputFocus(item: CartItem): void {
    const cartItemId = item.cartItemId || item.id;
    this.qtyInputFocus.add(cartItemId);
  }

  /**
   * Parse quantity input to number
   */
  onQuantityInputChange(item: CartItem, event: any): void {
    const value = event.target.value;
    const parsed = Number(value);
    if (!isNaN(parsed) && parsed > 0) {
      item.quantity = parsed;
    }
  }

  private performQuantityUpdate(
    item: CartItem,
    quantity: number,
    oldQuantity: number,
    isLoggedIn: boolean,
    cartItemId: string | number
  ): void {
    if (!isLoggedIn) {
      // Update local cart
      this.cartService.updateLocalCartItem(String(cartItemId), quantity);
      item.quantity = quantity;
      item.totalPrice = item.price * quantity;
      this.quantityBeforeEdit.set(cartItemId, quantity);
      this.updateTotal();
      this.cdr.markForCheck();
      this.message.success('Cập nhật số lượng thành công!');
      return;
    }

    // Calculate delta (change amount): new - old
    const delta = quantity - oldQuantity;

    // If no change, don't call API
    if (delta === 0) {
      this.quantityBeforeEdit.delete(cartItemId);
      return;
    }

    this.itemLoadingMap.set(cartItemId, true);
    this.cdr.markForCheck();

    // Send delta to API (positive = add, negative = reduce)
    this.cartService
      .updateCartItem(String(cartItemId), delta)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          // Always clear loading state
          this.itemLoadingMap.delete(cartItemId);
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000) {
            // Update quantity in UI with the NEW quantity (not delta)
            item.quantity = quantity;
            this.quantityBeforeEdit.set(cartItemId, quantity);
            this.updateTotal();
            this.cdr.markForCheck(); // Trigger change detection
            this.message.success('Cập nhật số lượng thành công!');
          } else {
            // Revert if failed
            item.quantity = oldQuantity;
            this.cdr.markForCheck();
            this.message.error('Cập nhật thất bại!');
          }
        },
        error: (error: any) => {
          // Revert if failed
          item.quantity = oldQuantity;
          this.cdr.markForCheck();
          this.message.error('Lỗi cập nhật số lượng!');
        },
      });
  }

  onQuantityFocus(item: CartItem): void {
    // When user changes quantity, update the stored "old quantity" to be the current quantity
    // This is called after ngModel updates item.quantity
    const cartItemId = item.cartItemId || item.id;
    // Just log, the quantityBeforeEdit is already set during loadCart
  }

  removeItem(itemId: string | number): void {
    const isLoggedIn = this.authService.isAuthenticated();

    if (!isLoggedIn) {
      // Remove from local cart
      this.cartService.removeFromLocalCart(String(itemId));
      this.cartItems = this.cartItems.filter(
        item => String(item.id) !== String(itemId)
      );
      this.selectedItems.delete(String(itemId));
      this.quantityBeforeEdit.delete(itemId);
      this.updateTotal();
      this.cartPreviewService.refreshCart(); // Update cart count
      this.cdr.markForCheck();
      this.message.success('Đã xóa khỏi giỏ hàng!');
      return;
    }

    // Remove from server cart
    this.cartService
      .removeFromCart(String(itemId))
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000) {
            // Remove item from list - check both id and cartItemId
            this.cartItems = this.cartItems.filter(item => {
              const itemCartId = item.cartItemId || item.id;
              return itemCartId !== itemId;
            });
            this.selectedItems.delete(String(itemId));
            this.quantityBeforeEdit.delete(itemId);
            this.updateTotal();
            this.cartPreviewService.refreshCart(); // Update cart count
            this.cdr.markForCheck();
            // Reload cart to sync with server
            this.loadCart();
          }
        },
        error: (error: any) => {},
      });
  }

  toggleSelectItem(itemId: string | number): void {
    const id = String(itemId);
    if (this.selectedItems.has(id)) {
      this.selectedItems.delete(id);
    } else {
      this.selectedItems.add(id);
    }
    this.updateTotal();
  }

  toggleSelectAll(checked: boolean): void {
    if (checked) {
      this.cartItems.forEach(item => this.selectedItems.add(String(item.id)));
    } else {
      this.selectedItems.clear();
    }
    this.updateTotal();
  }

  isAllSelected(): boolean {
    return (
      this.cartItems.length > 0 &&
      this.selectedItems.size === this.cartItems.length
    );
  }

  isSomeSelected(): boolean {
    return (
      this.selectedItems.size > 0 &&
      this.selectedItems.size < this.cartItems.length
    );
  }

  private updateTotal(): void {
    this.totalPrice = 0;
    this.totalQuantity = 0;
    this.cartItems.forEach(item => {
      if (this.selectedItems.has(String(item.id))) {
        this.totalPrice += item.price * item.quantity;
        this.totalQuantity += item.quantity;
      }
    });
    this.cdr.markForCheck();
  }

  clearCart(): void {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?')) {
      this.cartService
        .clearCart()
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            if (response.code === 1000) {
              this.cartItems = [];
              this.selectedItems.clear();
              this.updateTotal();
              this.cartPreviewService.refreshCart(); // Update cart count
              this.cdr.markForCheck();
            }
          },
          error: (error: any) => {},
        });
    }
  }

  checkout(): void {
    if (this.selectedItems.size === 0) {
      alert('Vui lòng chọn sản phẩm để thanh toán');
      return;
    }

    // Get selected items
    const selectedItems = this.cartItems.filter(item =>
      this.selectedItems.has(String(item.id))
    );

    // Check stock for all selected items before checkout
    this.verifySelectedItemsStock(selectedItems);
  }

  /**
   * Verify stock availability for all selected items
   */
  private verifySelectedItemsStock(selectedItems: CartItem[]): void {
    this.loading = true;
    this.cdr.markForCheck();

    let completedChecks = 0;
    let hasStockIssue = false;
    const outOfStockItems: string[] = [];
    const productsToCheck = new Set<string>();

    // Collect unique SPU IDs to check
    selectedItems.forEach(item => {
      productsToCheck.add(item.productSpuId);
    });

    // Check stock for each product
    productsToCheck.forEach(spuId => {
      this.productService
        .getProductDetail(spuId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response: any) => {
            completedChecks++;

            if (response.code === 1000 && response.result) {
              const product = response.result;

              // Check each selected item with this SPU ID
              selectedItems.forEach(cartItem => {
                if (cartItem.productSpuId === spuId) {
                  const skuId = cartItem.productSkuId;
                  const sku = product.skus?.find((s: any) => s.id === skuId);
                  const stock = sku
                    ? sku.skuStock !== undefined
                      ? sku.skuStock
                      : sku.stock || 0
                    : 0;

                  // Check if requested quantity exceeds stock
                  if (cartItem.quantity > stock) {
                    hasStockIssue = true;
                    outOfStockItems.push(
                      `${cartItem.name} (yêu cầu: ${cartItem.quantity}, còn: ${stock})`
                    );
                  }
                }
              });
            }

            // If all checks completed, proceed or show error
            if (completedChecks === productsToCheck.size) {
              this.loading = false;
              this.cdr.markForCheck();

              if (hasStockIssue) {
                const messageLines = outOfStockItems
                  .map(item => `• ${item}`)
                  .join('\n');
                this.modal.error({
                  nzTitle: 'Sản phẩm không đủ hàng',
                  nzContent: messageLines,
                  nzOkText: 'Đóng',
                  nzOkType: 'primary',
                  nzOkDanger: true,
                  nzCentered: true,
                  nzWidth: 500,
                  nzBodyStyle: {
                    'border-radius': '0px',
                    padding: '16px',
                  },
                  nzWrapClassName: 'out-of-stock-modal',
                });
                return;
              }

              // All stock checks passed, proceed to checkout
              this.proceedToCheckout(selectedItems);
            }
          },
          error: (error: any) => {
            completedChecks++;

            if (completedChecks === productsToCheck.size) {
              this.loading = false;
              this.modal.error({
                nzTitle: 'Lỗi',
                nzContent: 'Lỗi kiểm tra tồn kho. Vui lòng thử lại!',
                nzOkText: 'Đóng',
              });
              this.cdr.markForCheck();
            }
          },
        });
    });
  }

  /**
   * Proceed to checkout after stock verification
   */
  private proceedToCheckout(selectedItems: CartItem[]): void {
    // Get selected items in format for checkout
    const cartItemRequests = selectedItems.map(item => ({
      productSkuId: item.productSkuId,
      quantity: item.quantity,
    }));

    sessionStorage.setItem('checkoutItems', JSON.stringify(cartItemRequests));
    sessionStorage.setItem('buyFromCart', 'true');

    // Navigate to checkout page
    this.router.navigate(['/checkout']);
  }

  continueShopping(): void {
    this.router.navigate(['/category']);
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }

  isItemSelected(itemId: string | number): boolean {
    return this.selectedItems.has(String(itemId));
  }
}
