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
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CartService } from '../../shared/data-access/api/cart.service';
import {
  CartItem,
  CartResponse,
} from '../../shared/data-access/model/cart.model';
import { ProductService } from '../../shared/data-access/api/product.service';
import { AuthService } from '../../shared/data-access/api/auth.service';
import { environment } from '../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputNumberModule,
    NzCheckboxModule,
    NzTableModule,
    NzEmptyModule,
    NzSpinModule,
    NzDividerModule,
  ],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartComponent implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  selectedItems: Set<string> = new Set();
  loading = false;
  totalPrice = 0;
  totalQuantity = 0;
  private destroy$ = new Subject<void>();
  private quantityBeforeEdit: Map<string | number, number> = new Map();
  private skuStockCache: Map<string, number> = new Map(); // Cache for SKU stocks
  private message = inject(NzMessageService);
  private authService = inject(AuthService);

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
    console.log('🔄 Cart page: Loading cart...');

    const isLoggedIn = this.authService.isAuthenticated();
    console.log('🔐 isLoggedIn:', isLoggedIn);

    if (!isLoggedIn) {
      // Show local cart for unauthenticated users
      console.log('📱 Cart page: Showing local cart...');
      this.loadLocalCart();
      return;
    }

    // Load server cart for authenticated users
    this.cartService
      .getCart()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Cart page: Cart loaded:', response);
          console.log('✅ Response code:', response.code);
          console.log('✅ Response result:', response.result);
          if (response.code === 1000 && response.result) {
            console.log(
              '✅ Response result cartItems:',
              response.result.cartItems
            );
            // Assign directly without deep copy
            this.cartItems = response.result.cartItems || [];
            console.log('📦 Cart page: Items set:', this.cartItems);
            console.log('📦 Cart page: Items count:', this.cartItems.length);

            // Save initial quantities from API response
            this.cartItems.forEach(item => {
              const cartItemId = item.cartItemId || item.id;
              this.quantityBeforeEdit.set(cartItemId, item.quantity);
              console.log(
                '💾 Saved initial quantity for item',
                cartItemId,
                ':',
                item.quantity
              );
            });

            if (this.cartItems.length > 0) {
              console.log('📦 First item:', this.cartItems[0]);
              console.log(
                '📦 First item keys:',
                Object.keys(this.cartItems[0])
              );
              console.log('📦 First item name:', this.cartItems[0].name);
              console.log('📦 First item price:', this.cartItems[0].price);
              console.log(
                '📦 First item quantity:',
                this.cartItems[0].quantity
              );
            }
            this.updateTotal();
          } else {
            console.error('❌ Response code is not 1000 or result is null');
          }
          this.loading = false;
          this.cdr.markForCheck(); // Trigger change detection
        },
        error: (error: any) => {
          console.error('❌ Cart page: Error loading cart:', error);
          console.error('❌ Error status:', error.status);
          console.error('❌ Error message:', error.message);
          console.error('❌ Full error:', error);
          this.loading = false;
        },
      });
  }

  private loadLocalCart(): void {
    try {
      const localItems = this.cartService.getLocalCartItems();
      console.log('📱 Cart page: Local cart items:', localItems);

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
          console.log(
            '💾 Cart page: Saved initial quantity for local item',
            cartItemId,
            ':',
            item.quantity
          );
        });

        this.updateTotal();
        this.cdr.markForCheck();
        console.log(
          '📦 Cart page: Local cart data set, items count:',
          this.cartItems.length
        );
      } else {
        this.cartItems = [];
        this.cdr.markForCheck();
      }
      this.loading = false;
      this.cdr.markForCheck();
    } catch (error) {
      console.error('❌ Cart page: Error loading local cart:', error);
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  updateQuantity(item: CartItem, quantity: number): void {
    console.log('📝 Cart page: updateQuantity called');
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
    // Get old quantity from map, if not found use current item.quantity
    const oldQuantity =
      this.quantityBeforeEdit.get(cartItemId) || item.quantity;
    console.log('📝 oldQuantity:', oldQuantity, 'newQuantity:', quantity);

    // Check stock before updating
    const skuId = item.productSkuId;
    console.log('📝 Checking stock for SKU:', skuId);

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
              console.log('📝 Fetched stock for SKU', skuId, ':', stock);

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
    item: CartItem,
    quantity: number,
    oldQuantity: number,
    isLoggedIn: boolean,
    cartItemId: string | number
  ): void {
    if (!isLoggedIn) {
      // Update local cart
      console.log('📱 Cart page: Updating local cart...');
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
    console.log('📝 delta:', delta, '(', quantity, '-', oldQuantity, ')');

    // If no change, don't call API
    if (delta === 0) {
      console.log('📝 No change in quantity, skipping update');
      this.quantityBeforeEdit.delete(cartItemId);
      return;
    }

    // Send delta to API (positive = add, negative = reduce)
    this.cartService
      .updateCartItem(String(cartItemId), delta)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log('✅ Cart page: updateCartItem response:', response);
          console.log('✅ Response code:', response.code);
          if (response.code === 1000) {
            console.log('✅ Update successful');
            // Update quantity in UI with the NEW quantity (not delta)
            item.quantity = quantity;
            this.quantityBeforeEdit.delete(cartItemId);
            this.updateTotal();
            this.cdr.markForCheck();
            this.message.success('Cập nhật số lượng thành công!');
            console.log('✅ UI updated with new quantity:', quantity);
          } else {
            console.error('❌ Response code is not 1000');
            // Revert if failed
            item.quantity = oldQuantity;
            this.message.error('Cập nhật thất bại!');
            this.cdr.markForCheck();
          }
        },
        error: (error: any) => {
          console.error('❌ Error updating item quantity:', error);
          console.error('❌ Error status:', error.status);
          console.error('❌ Error URL:', error.url);
          // Revert if failed
          item.quantity = oldQuantity;
          this.message.error('Lỗi cập nhật số lượng!');
          this.cdr.markForCheck();
        },
      });
  }

  onQuantityFocus(item: CartItem): void {
    // When user changes quantity, update the stored "old quantity" to be the current quantity
    // This is called after ngModel updates item.quantity
    const cartItemId = item.cartItemId || item.id;
    // Just log, the quantityBeforeEdit is already set during loadCart
    console.log(
      '� Quantity changed for item',
      cartItemId,
      'new value:',
      item.quantity
    );
  }

  removeItem(itemId: string | number): void {
    console.log('🗑️ Cart page: Removing item:', itemId);

    const isLoggedIn = this.authService.isAuthenticated();

    if (!isLoggedIn) {
      // Remove from local cart
      console.log('📱 Cart page: Removing from local cart...');
      this.cartService.removeFromLocalCart(String(itemId));
      this.cartItems = this.cartItems.filter(
        item => String(item.id) !== String(itemId)
      );
      this.selectedItems.delete(String(itemId));
      this.quantityBeforeEdit.delete(itemId);
      this.updateTotal();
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
          console.log('✅ Item removed:', response);
          if (response.code === 1000) {
            // Remove item from list - check both id and cartItemId
            this.cartItems = this.cartItems.filter(item => {
              const itemCartId = item.cartItemId || item.id;
              return itemCartId !== itemId;
            });
            this.selectedItems.delete(String(itemId));
            this.quantityBeforeEdit.delete(itemId);
            this.updateTotal();
            this.cdr.markForCheck();
            console.log('✅ Item removed from UI, reloading cart...');
            // Reload cart to sync with server
            this.loadCart();
          }
        },
        error: (error: any) => {
          console.error('❌ Error removing item:', error);
          console.error('❌ Error status:', error.status);
          console.error('❌ Error URL:', error.url);
        },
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
              this.cdr.markForCheck();
            }
          },
          error: (error: any) => {
            console.error('Error clearing cart:', error);
          },
        });
    }
  }

  checkout(): void {
    if (this.selectedItems.size === 0) {
      alert('Vui lòng chọn sản phẩm để thanh toán');
      return;
    }
    // Navigate to checkout page or implement checkout logic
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
