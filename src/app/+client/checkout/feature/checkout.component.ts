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
import { Router, ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzListModule } from 'ng-zorro-antd/list';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CheckoutService } from '../data-access/api/checkout.service';
import { CartService } from '../../cart/data-access/api/cart.service';
import { AuthService } from '../../+auth/data-access/api/auth.service';
import {
  CheckoutItemResponse,
  CheckoutResponse,
  Voucher,
  PaymentMethod,
  CartItemRequest,
  VoucherListResponse,
} from '../data-access/model/checkout.model';
import {
  Address,
  CreateAddressRequest,
} from '../../profile/data-access/model/address.model';
import { CartItem } from '../../cart/data-access/model/cart.model';
import { environment } from '../../../../environments/environment';
import { CheckoutAddressComponent } from './checkout-address/checkout-address.component';
import { AddressService } from '../../profile/data-access/api/address.service';
import { ProductService } from '../../product/data-access/api/product.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzCardModule,
    NzTableModule,
    NzEmptyModule,
    NzSpinModule,
    NzDividerModule,
    NzSelectModule,
    NzRadioModule,
    NzInputModule,
    NzFormModule,
    NzBadgeModule,
    NzTagModule,
    NzListModule,
    NzModalModule,
    CheckoutAddressComponent,
  ],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutComponent implements OnInit, OnDestroy {
  loading = false;
  isPlacingOrder = false; // Prevent multiple click submissions
  items: CheckoutItemResponse[] = [];
  selectedAddress: Address | null = null;
  selectedVoucher: Voucher | null = null;
  selectedPaymentMethod: PaymentMethod | null = null;
  addresses: Address[] = [];
  vouchers: Voucher[] = [];
  paymentMethods: PaymentMethod[] = [];

  showAddressList = false;
  showVoucherList = false;

  // Address Modal State
  isAddressModalVisible = false;
  editingAddress: Address | null = null;
  submittingAddress = false;

  finalAmount = 0;
  discountAmount = 0;
  totalAmount = 0;
  feeShip = 0;
  totalWeight = 0;
  expectedDeliveryTime = '';

  private skuStockCache: Map<string, number> = new Map(); // Cache for SKU stocks
  private cartItemRequests: CartItemRequest[] = []; // Store original cart items

  private destroy$ = new Subject<void>();
  private message = inject(NzMessageService);
  private authService = inject(AuthService);
  private addressService = inject(AddressService);
  private modal = inject(NzModalService);

  constructor(
    private checkoutService: CheckoutService,
    private cartService: CartService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private productService: ProductService
  ) {}

  ngOnInit(): void {
    this.initCheckout();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initCheckout(): void {
    this.loading = true;

    const selectedItems = this.getSelectedCartItems();

    if (!selectedItems || selectedItems.length === 0) {
      this.message.error('Không có sản phẩm để thanh toán');
      this.loading = false;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.router.navigate(['/cart']);
      }, 500);
      return;
    }

    // Store original cart items for reuse
    this.cartItemRequests = selectedItems;

    // Get buyFromCart flag from sessionStorage
    const buyFromCart = sessionStorage.getItem('buyFromCart') === 'true';

    this.checkoutService
      .checkout(selectedItems, undefined, undefined, buyFromCart)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.code === 1000 && response.result) {
            this.loadCheckoutData(response.result);
            this.loading = false;
            this.cdr.markForCheck();
          } else {
            this.message.error('Lỗi khi tải dữ liệu thanh toán');
            this.loading = false;
            this.cdr.markForCheck();
            setTimeout(() => {
              this.router.navigate(['/cart']);
            }, 1000);
          }
        },
        error: error => {
          this.message.error('Lỗi khi tải dữ liệu thanh toán');
          this.loading = false;
          this.cdr.markForCheck();
          setTimeout(() => {
            this.router.navigate(['/cart']);
          }, 1000);
        },
      });
  }

  private loadCheckoutData(data: CheckoutResponse): void {
    this.items = data.checkOutItemResponses || [];
    this.addresses = data.address || [];
    this.vouchers = data.vouchers || [];
    this.paymentMethods = data.paymentMethod || [];

    this.finalAmount = data.finalAmount || 0;
    this.discountAmount = data.discountAmount || 0;
    this.totalAmount = data.totalAmount || 0;
    this.feeShip = data.feeShip || 0;
    this.totalWeight = data.totalWeight || 0;
    this.expectedDeliveryTime = data.expectedDeliveryTime || '';

    // Only set address if not already selected (first time)
    if (!this.selectedAddress) {
      const defaultAddr = this.addresses.find(addr => addr.defaultAddress);
      this.selectedAddress =
        defaultAddr || (this.addresses.length > 0 ? this.addresses[0] : null);
    }

    // Only set payment method if not already selected (first time)
    if (!this.selectedPaymentMethod) {
      this.selectedPaymentMethod =
        this.paymentMethods.length > 0 ? this.paymentMethods[0] : null;
    }

    // Keep selected voucher if user already chose one
    // (selectedVoucher will be updated via selectVoucher method)
  }

  private getSelectedCartItems(): CartItemRequest[] {
    // Try to get from sessionStorage (passed from cart component)
    const stored = sessionStorage.getItem('checkoutItems');
    if (stored) {
      const items = JSON.parse(stored);
      sessionStorage.removeItem('checkoutItems');
      return items;
    }
    return [];
  }

  toggleAddressList(): void {
    this.showAddressList = !this.showAddressList;
    this.showVoucherList = false; // Close voucher list if opening address list
  }

  toggleVoucherList(): void {
    this.showVoucherList = !this.showVoucherList;
    this.showAddressList = false; // Close address list if opening voucher list
  }

  selectAddress(address: Address): void {
    // Check if address is actually different
    if (this.selectedAddress?.id === address.id) {
      this.showAddressList = false;
      return;
    }

    this.selectedAddress = address;
    this.showAddressList = false;

    // Call checkout API with new address + keep existing voucher if selected
    this.refreshCheckout(this.selectedVoucher?.voucherCode, address.id);
  }

  selectVoucher(voucher: Voucher | null): void {
    // Check if voucher is actually different
    if (this.selectedVoucher?.id === voucher?.id) {
      this.showVoucherList = false;
      return;
    }

    // If selecting a voucher, validate it
    if (voucher) {
      const validationError = this.validateVoucher(voucher);
      if (validationError) {
        this.message.error(validationError);
        return;
      }
    }

    this.selectedVoucher = voucher;
    this.showVoucherList = false;

    // Call checkout API with new voucher + keep existing address
    this.refreshCheckout(voucher?.voucherCode, this.selectedAddress?.id);
  }

  compareAddresses(a: Address, b: Address): boolean {
    return a && b ? a.id === b.id : a === b;
  }

  compareVouchers(a: Voucher, b: Voucher): boolean {
    return a && b ? a.id === b.id : a === b;
  }

  /**
   * Validate voucher: check quantity and expiry date
   */
  private validateVoucher(voucher: Voucher): string | null {
    if (!voucher) {
      return null;
    }

    // Check if voucher has quantity left
    if (voucher.amount <= 0) {
      return 'Voucher này đã hết số lượng';
    }

    // Check if voucher has expired
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(voucher.endDate);
    endDate.setHours(0, 0, 0, 0);

    if (today > endDate) {
      return 'Voucher này đã hết hạn';
    }

    return null;
  }

  /**
   * Show modal to add new address
   */
  showAddAddressModal(): void {
    this.editingAddress = null;
    this.isAddressModalVisible = true;
    this.cdr.markForCheck();
  }

  /**
   * Show modal to edit address
   */
  showEditAddressModal(address: Address): void {
    this.editingAddress = address;
    this.isAddressModalVisible = true;
    this.cdr.markForCheck();
  }

  /**
   * Handle address form submission
   */
  onAddressFormSubmitted(addressData: CreateAddressRequest): void {
    this.submittingAddress = true;
    this.cdr.markForCheck();

    if (this.editingAddress) {
      // Update existing address
      this.addressService
        .updateAddress(this.editingAddress.id, addressData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: response => {
            this.message.success('Cập nhật địa chỉ thành công');
            this.submittingAddress = false;
            this.isAddressModalVisible = false;
            this.editingAddress = null;
            this.cdr.markForCheck();
            // Reload checkout data to get updated addresses
            this.reloadAddresses();
          },
          error: error => {
            this.message.error('Lỗi khi cập nhật địa chỉ');
            this.submittingAddress = false;
            this.cdr.markForCheck();
          },
        });
    } else {
      // Create new address
      this.addressService
        .createAddress(addressData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: response => {
            this.message.success('Thêm địa chỉ thành công');
            this.submittingAddress = false;
            this.isAddressModalVisible = false;
            this.editingAddress = null;
            this.cdr.markForCheck();
            // Reload checkout data to get updated addresses
            this.reloadAddresses();
          },
          error: error => {
            this.message.error('Lỗi khi thêm địa chỉ');
            this.submittingAddress = false;
            this.cdr.markForCheck();
          },
        });
    }
  }

  /**
   * Reload addresses from API and recalculate checkout
   */
  private reloadAddresses(): void {
    this.addressService
      .getAddresses()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          this.addresses = response.result || [];
          // // Auto select the first address if none selected
          // if (!this.selectedAddress && this.addresses.length > 0) {
          //   const defaultAddr = this.addresses.find(
          //     addr => addr.defaultAddress
          //   );
          //   this.selectedAddress = defaultAddr || this.addresses[0];
          // }
          // // Auto show the address list after loading
          // this.showAddressList = true;
          this.cdr.markForCheck();

          // Auto-select the newly added address (last one in list)
          if (this.addresses.length > 0) {
            const newAddress = this.addresses[this.addresses.length - 1];
            this.selectedAddress = newAddress;

            // Close modal and refresh checkout with new address to recalculate fees
            this.isAddressModalVisible = false;
            this.refreshCheckout(
              this.selectedVoucher?.voucherCode,
              newAddress.id
            );
          }
        },
        error: error => {
          this.message.error('Lỗi khi tải danh sách địa chỉ');
        },
      });
  }

  /**
   * Public method để component con gọi reload addresses
   */
  loadAddresses(): void {
    this.reloadAddresses();
  }

  private refreshCheckout(voucherCode?: string, addressId?: string): void {
    this.loading = true;

    this.checkoutService
      .checkout(this.cartItemRequests, voucherCode, addressId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.code === 1000 && response.result) {
            this.loadCheckoutData(response.result);
            this.loading = false;
            this.cdr.markForCheck();
          } else {
            this.message.error('Lỗi khi cập nhật thanh toán');
            this.loading = false;
            this.cdr.markForCheck();
          }
        },
        error: error => {
          this.message.error('Lỗi khi cập nhật thanh toán');
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(value);
  }

  placeOrder(): void {
    // Prevent multiple submissions
    if (this.isPlacingOrder) {
      return;
    }

    // Validate required fields
    if (!this.selectedAddress) {
      this.modal.error({
        nzTitle: 'Thông báo',
        nzContent: 'Vui lòng thêm địa chỉ nhận hàng',
        nzOkText: 'Đóng',
        nzCentered: true,
      });
      return;
    }

    if (!this.selectedPaymentMethod) {
      this.message.error('Vui lòng chọn phương thức thanh toán');
      return;
    }

    if (this.items.length === 0) {
      this.message.error('Không có sản phẩm để đặt hàng');
      return;
    }

    // Validate selected voucher if it exists (check if it's still valid)
    if (this.selectedVoucher) {
      const validationError = this.validateVoucher(this.selectedVoucher);
      if (validationError) {
        this.message.error(validationError);
        return;
      }
    }

    // Mark as placing order to prevent multiple submissions
    this.isPlacingOrder = true;
    this.cdr.markForCheck();

    // Step 1: Check stock availability for all items (similar to cart-preview logic)
    this.checkStockAndPlaceOrder();
  }

  /**
   * Check stock for all items before placing order
   * Similar to cart-preview.component.ts updateItemQuantity logic
   */
  private checkStockAndPlaceOrder(): void {
    this.loading = true;
    let itemsToCheck = [...this.items];
    let outOfStockItems: { name: string; skuId: string }[] = [];

    // Check each item's stock sequentially
    const checkNextItem = (index: number) => {
      if (index >= itemsToCheck.length) {
        // All items checked
        if (outOfStockItems.length > 0) {
          this.loading = false;
          this.isPlacingOrder = false;
          // this.message.error('Một số sản phẩm đã hết hàng');
          this.showOutOfStockMessage(outOfStockItems);
          this.cdr.markForCheck();
          return;
        }
        // All items have stock, proceed to create order
        this.createOrder();
        return;
      }

      const item = itemsToCheck[index];
      const skuId = item.productSkuId;

      // Check if we have cached stock
      if (this.skuStockCache.has(skuId)) {
        const cachedStock = this.skuStockCache.get(skuId)!;
        if (cachedStock <= 0 || item.quantity > cachedStock) {
          outOfStockItems.push({
            name: item.name,
            skuId: skuId,
          });
        }
        // Check next item
        checkNextItem(index + 1);
        return;
      }

      // Fetch product detail to get stock (like cart-preview does)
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

              // Check if item's quantity exceeds stock
              if (stock <= 0 || item.quantity > stock) {
                outOfStockItems.push({
                  name: item.name,
                  skuId: skuId,
                });
              }
            }
            // Check next item
            checkNextItem(index + 1);
          },
          error: (error: any) => {
            // On error, skip this item and continue (don't block the order)
            checkNextItem(index + 1);
          },
        });
    };

    // Start checking items
    checkNextItem(0);
  }

  /**
   * Show out of stock message in modal dialog
   */
  private showOutOfStockMessage(
    products: { name: string; skuId: string }[]
  ): void {
    const productList = products.map(p => `• ${p.name}`).join('\n');
    this.modal.create({
      nzTitle: 'Thông báo',
      nzContent: `Sản phẩm này đã hết hàng! Vui lòng chọn sản phẩm khác giúp shop!`,
      nzOkText: 'Đi tới danh mục',
      nzCancelText: 'Quay lại',
      nzOnOk: () => {
        this.router.navigate(['/category']);
      },
    });
  }

  /**
   * Create order after stock check passes
   */
  private createOrder(): void {
    // Get buyFromCart flag from sessionStorage
    const buyFromCart = sessionStorage.getItem('buyFromCart') === 'true';

    // Build shipping address safely (handle null ward/district/province)
    const shippingAddressParts: string[] = [];
    if (this.selectedAddress?.detailAddress) {
      shippingAddressParts.push(this.selectedAddress.detailAddress);
    }
    if (this.selectedAddress?.ward?.name) {
      shippingAddressParts.push(this.selectedAddress.ward.name);
    }
    if (this.selectedAddress?.district?.name) {
      shippingAddressParts.push(this.selectedAddress.district.name);
    }
    if (this.selectedAddress?.province?.name) {
      shippingAddressParts.push(this.selectedAddress.province.name);
    }
    const shippingAddress = shippingAddressParts.join(', ');

    // Prepare order data
    const createOrderRequest: any = {
      voucherCode: this.selectedVoucher?.voucherCode,
      feeShip: this.feeShip,
      receiverName: this.selectedAddress?.name || '',
      receiverPhone: this.selectedAddress?.phoneNumber || '',
      shippingStreet: this.selectedAddress?.detailAddress || '',
      wardId: this.selectedAddress?.ward?.id || '',
      districtId: this.selectedAddress?.district?.id || '',
      provinceId: this.selectedAddress?.province?.id || '',
      shippingAddress: shippingAddress,
      orderItems: this.items.map(item => ({
        productSkuId: item.productSkuId,
        quantity: item.quantity,
      })),
      buyFromCart: buyFromCart,
    };

    // Create order
    this.checkoutService
      .createOrder(createOrderRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.code === 1000 && response.result) {
            const orderId = response.result.id;
            // Get payment URL
            this.getPaymentUrl(orderId);
          } else {
            // Check if error is due to voucher expiration or out of stock
            const errorMessage = response.message?.toLowerCase() || '';
            if (
              errorMessage.includes('voucher') ||
              errorMessage.includes('expired') ||
              errorMessage.includes('hết')
            ) {
              // Re-validate voucher to give specific message
              if (this.selectedVoucher) {
                const validationError = this.validateVoucher(
                  this.selectedVoucher
                );
                if (validationError) {
                  this.message.error(validationError);
                } else {
                  this.message.error('Voucher hết hạn hoặc không hợp lệ');
                }
              } else {
                this.message.error('Lỗi khi tạo đơn hàng');
              }
            } else {
              this.message.error('Lỗi khi tạo đơn hàng');
            }
            this.loading = false;
            this.isPlacingOrder = false;
            this.cdr.markForCheck();
          }
        },
        error: error => {
          // Check if error is due to voucher expiration or out of stock
          const errorMessage =
            error?.error?.message?.toLowerCase() ||
            error?.message?.toLowerCase() ||
            '';
          if (
            errorMessage.includes('voucher') ||
            errorMessage.includes('expired') ||
            errorMessage.includes('hết')
          ) {
            // Re-validate voucher to give specific message
            if (this.selectedVoucher) {
              const validationError = this.validateVoucher(
                this.selectedVoucher
              );
              if (validationError) {
                this.message.error(validationError);
              } else {
                this.message.error('Voucher hết hạn hoặc không hợp lệ');
              }
            } else {
              this.message.error('Lỗi khi tạo đơn hàng');
            }
          } else {
            this.message.error('Lỗi khi tạo đơn hàng');
          }
          this.loading = false;
          this.isPlacingOrder = false;
          this.cdr.markForCheck();
        },
      });
  }

  private getPaymentUrl(orderId: string): void {
    const paymentMethodId = this.selectedPaymentMethod?.id || 'PM_VNPAY';

    this.checkoutService
      .getPaymentUrl(orderId, paymentMethodId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.code === 1000 && response.result) {
            // Redirect to payment URL
            window.location.href = response.result;
          } else {
            this.message.error('Lỗi khi lấy link thanh toán');
            this.loading = false;
            this.cdr.markForCheck();
          }
        },
        error: error => {
          this.message.error('Lỗi khi lấy link thanh toán');
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  backToCart(): void {
    this.router.navigate(['/cart']);
  }
}
