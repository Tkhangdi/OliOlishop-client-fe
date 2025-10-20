import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NzBreadCrumbModule } from 'ng-zorro-antd/breadcrumb';
import { NzImageModule } from 'ng-zorro-antd/image';
import { NzRateModule } from 'ng-zorro-antd/rate';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ProductService } from '../../../../../shared/data-access/api/product.service';
import {
  CartService,
  CartItem,
} from '../../../../../shared/data-access/api/cart.service';
import { CartPreviewService } from '../../../../../shared/data-access/service/cart-preview.service';
import { AuthService } from '../../../../../shared/data-access/api/auth.service';
import {
  ProductDetail,
  SkuAttr,
  Sku,
} from '../../../../../shared/data-access/model/product-detail.model';
import { environment } from '../../../../../../environments/environment';

@Component({
  selector: 'app-show-details-product',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    NzBreadCrumbModule,
    NzImageModule,
    NzRateModule,
    NzButtonModule,
    NzSpinModule,
    NzCardModule,
    NzGridModule,
    NzDividerModule,
    NzIconModule,
    NzEmptyModule,
    NzInputNumberModule,
  ],
  templateUrl: './show_details_product.component.html',
  styleUrl: './show_details_product.component.scss',
})
export class ShowDetailsProductComponent implements OnInit {
  productDetail: ProductDetail | null = null;
  loading = false;
  error: string | null = null;

  // Selected SKU attributes: { "Màu sắc": "id1", "Size": "id2" }
  selectedSkuAttrs: Map<string, string> = new Map();
  selectedSku: Sku | null = null; // SKU được chọn dựa trên combination

  currentImageIndex = 0;
  currentImageUrl: string | null = null; // Ảnh hiện tại (có thể từ media hoặc attribute)
  ratingValue = 4.5;
  groupedSkuAttrs: { name: string; attrs: SkuAttr[] }[] = [];
  quantity = 1;
  minQuantity = 1;
  maxQuantity = 999;

  private authService = inject(AuthService);
  private message = inject(NzMessageService);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private cartService: CartService,
    private cartPreviewService: CartPreviewService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const productId = params['id'];
      if (productId) {
        this.loadProductDetail(productId);
      }
    });
  }

  loadProductDetail(productId: string): void {
    this.loading = true;
    this.error = null; // Reset error
    this.productDetail = null; // Reset product detail
    this.cdr.detectChanges(); // Force UI update

    this.productService.getProductDetail(productId).subscribe({
      next: response => {
        console.log('✅ Product detail loaded:', response);

        // Kiểm tra code response
        if (response.code === 1000 && response.result) {
          this.productDetail = response.result;

          // Group SKU attributes by name
          this.groupSkuAttributes();

          // Auto-select first available option for each attribute group
          this.autoSelectFirstOptions();

          this.error = null;
        } else {
          // Handle error response from API
          this.error = response.message || 'Không thể tải thông tin sản phẩm';
          this.productDetail = null;
        }

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('❌ Error loading product detail:', error);

        // Xử lý các loại lỗi khác nhau
        if (error.code === 3007 || error.status === 404) {
          this.error = 'Sản phẩm không tồn tại hoặc đã bị xóa';
        } else if (error.message) {
          this.error = error.message;
        } else {
          this.error = 'Đã xảy ra lỗi khi tải thông tin sản phẩm';
        }

        this.loading = false;
        this.productDetail = null;
        this.cdr.detectChanges();
      },
    });
  }

  groupSkuAttributes(): void {
    if (!this.productDetail?.skuAttrs) return;

    const grouped = new Map<string, SkuAttr[]>();

    // Group tất cả SKU attributes theo name
    this.productDetail.skuAttrs.forEach(attr => {
      if (!grouped.has(attr.name)) {
        grouped.set(attr.name, []);
      }
      grouped.get(attr.name)!.push(attr);
    });

    this.groupedSkuAttrs = Array.from(grouped.entries()).map(
      ([name, attrs]) => ({
        name,
        attrs,
      })
    );
  }

  autoSelectFirstOptions(): void {
    // Tự động chọn option đầu tiên cho mỗi nhóm attribute
    this.groupedSkuAttrs.forEach(group => {
      if (group.attrs.length > 0) {
        const firstAvailableAttr = group.attrs.find(attr =>
          this.isSkuAttrAvailable(attr)
        );
        if (firstAvailableAttr) {
          this.selectedSkuAttrs.set(group.name, firstAvailableAttr.id);
        }
      }
    });

    // Update selected SKU dựa trên combination
    this.updateSelectedSku();
  }

  // Kiểm tra SKU attribute có available không (dựa trên SKU combinations)
  isSkuAttrAvailable(attr: SkuAttr): boolean {
    if (!this.productDetail) return false;

    // Tạo temporary selection với attr này
    const tempSelection = new Map(this.selectedSkuAttrs);
    tempSelection.set(attr.name, attr.id);

    // Kiểm tra xem có SKU nào match với combination này không
    const matchingSku = this.findMatchingSku(tempSelection);

    if (!matchingSku) return false;

    // Kiểm tra SKU có active và có stock không
    const isActive = !matchingSku.status || matchingSku.status === 'Active';
    const stock =
      matchingSku.skuStock !== undefined
        ? matchingSku.skuStock
        : matchingSku.stock || 0;
    const hasStock = stock > 0;

    return isActive && hasStock;
  }

  // Tìm SKU dựa trên selected attributes
  findMatchingSku(selection: Map<string, string>): Sku | null {
    if (!this.productDetail || selection.size === 0) return null;

    // Tạo expected skuCode từ selection
    // SKU code format: "{attr1_id}/{attr2_id}/..."
    const selectedAttrIds = Array.from(selection.values());

    // Tìm SKU có skuCode chứa tất cả các attr IDs
    return (
      this.productDetail.skus.find(sku => {
        const skuAttrIds = sku.skuCode.split('/');
        return selectedAttrIds.every(attrId => skuAttrIds.includes(attrId));
      }) || null
    );
  }

  updateSelectedSku(): void {
    this.selectedSku = this.findMatchingSku(this.selectedSkuAttrs);

    // Update hình ảnh nếu có attribute với image được chọn
    // Ưu tiên: SKU image > attribute image
    if (this.selectedSku && this.selectedSku.image) {
      // Nếu SKU có image riêng, dùng image của SKU
      const skuImageIndex = this.productDetail?.media.findIndex(img =>
        img.includes(this.selectedSku!.image)
      );
      if (skuImageIndex !== undefined && skuImageIndex !== -1) {
        this.currentImageIndex = skuImageIndex;
      }
    } else {
      // Nếu không, tìm attribute có image (thường là màu sắc)
      const selectedAttr = this.findSelectedAttrWithImage();
      if (selectedAttr && selectedAttr.image) {
        const attrImageIndex = this.productDetail?.media.findIndex(img =>
          img.includes(selectedAttr.image)
        );
        if (attrImageIndex !== undefined && attrImageIndex !== -1) {
          this.currentImageIndex = attrImageIndex;
        }
      }
    }

    // Update maxQuantity dựa trên stock của SKU được chọn
    if (this.selectedSku) {
      const stock =
        this.selectedSku.skuStock !== undefined
          ? this.selectedSku.skuStock
          : this.selectedSku.stock || 0;
      this.maxQuantity = Math.max(1, stock);
      // Reset quantity nếu vượt quá maxQuantity
      if (this.quantity > this.maxQuantity) {
        this.quantity = Math.min(this.quantity, this.maxQuantity);
      }
    }

    this.cdr.detectChanges();
  }

  // Tìm attribute được chọn có ảnh (thường là màu sắc)
  findSelectedAttrWithImage(): SkuAttr | null {
    if (!this.productDetail) return null;

    for (const [attrName, attrId] of this.selectedSkuAttrs.entries()) {
      const attr = this.productDetail.skuAttrs.find(a => a.id === attrId);
      if (attr && attr.image && attr.showPreviewImage === 'true') {
        return attr;
      }
    }

    return null;
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }

  onSkuAttrChange(attrName: string, attrId: string): void {
    console.log('🎨 Attribute changed:', attrName, attrId);

    // Update selected attribute
    this.selectedSkuAttrs.set(attrName, attrId);

    // Nếu attribute này có ảnh, hiển thị ảnh đó lên main image ngay lập tức
    const selectedAttr = this.productDetail?.skuAttrs.find(
      a => a.id === attrId
    );
    console.log('🖼️ Selected attribute:', selectedAttr);

    if (
      selectedAttr &&
      selectedAttr.image &&
      selectedAttr.showPreviewImage === 'true'
    ) {
      console.log('📸 Attribute has image:', selectedAttr.image);

      // Set ảnh attribute làm ảnh chính
      this.currentImageUrl = this.getImagePath(selectedAttr.image);
      this.currentImageIndex = -1; // -1 để đánh dấu đang dùng custom image
      console.log('✅ Set custom image URL:', this.currentImageUrl);

      this.cdr.detectChanges();
    }

    // Find and update selected SKU
    this.updateSelectedSku();
  }

  // Check if an attribute is currently selected
  isAttrSelected(attr: SkuAttr): boolean {
    return this.selectedSkuAttrs.get(attr.name) === attr.id;
  }

  // Get SKU info (price & stock) for an attribute
  getSkuInfoByAttr(
    attrName: string,
    attrId: string
  ): { price: number; stock: number } | null {
    if (!this.productDetail) return null;

    // Tạo temporary selection với attribute này
    const tempSelection = new Map(this.selectedSkuAttrs);
    tempSelection.set(attrName, attrId);

    // Tìm SKU match
    const matchingSku = this.findMatchingSku(tempSelection);
    if (!matchingSku) return null;

    const price = matchingSku.originalPrice || 0;
    const stock =
      matchingSku.skuStock !== undefined
        ? matchingSku.skuStock
        : matchingSku.stock || 0;

    return { price, stock };
  }

  // Get stock of a SKU
  getSkuStock(sku: Sku): number {
    return sku.skuStock !== undefined ? sku.skuStock : sku.stock || 0;
  }

  formatPrice(price: number): string {
    return `${price.toLocaleString('vi-VN')}₫`;
  }

  onAddToCart(): void {
    if (!this.selectedSku) {
      alert('Vui lòng chọn đủ các thuộc tính sản phẩm');
      return;
    }

    // Validate stock before adding
    const skuStock = this.getSkuStock(this.selectedSku);

    // Get current quantity in cart for this SKU (from local)
    let currentCartQuantity = 0;
    const localItems = this.cartService.getLocalCartItems();
    const existingLocalItem = localItems.find(
      item => item.productSkuId === this.selectedSku!.id
    );
    if (existingLocalItem) {
      currentCartQuantity = existingLocalItem.quantity;
    }

    // Check if total quantity (current + new) exceeds stock
    const totalQuantity = currentCartQuantity + this.quantity;
    if (totalQuantity > skuStock) {
      const availableToAdd = Math.max(0, skuStock - currentCartQuantity);
      this.message.error(
        `Không đủ hàng. Bạn đã có ${currentCartQuantity} sản phẩm này. ` +
          `Chỉ có thể thêm tối đa ${availableToAdd} sản phẩm nữa.`
      );
      return;
    }

    const isLoggedIn = this.authService.isAuthenticated();
    console.log('🔐 isLoggedIn:', isLoggedIn);

    // Build variant display text from selected attributes
    // Get attribute names from selectedSkuAttrs (keys) and lookup their display values
    const variantParts: string[] = [];
    this.selectedSkuAttrs.forEach((attrId, attrName) => {
      // Find the attribute in groupedSkuAttrs to get its display value
      const group = this.groupedSkuAttrs.find(g => g.name === attrName);
      if (group) {
        const attr = group.attrs.find(a => a.id === attrId);
        if (attr) {
          variantParts.push(attr.value); // Add attribute VALUE (e.g. "Đỏ", "L") not name
        }
      }
    });
    const variantDisplay =
      variantParts.length > 0
        ? variantParts.join(' / ')
        : this.selectedSku.skuCode || '';

    // Use SKU price
    const skuPrice = this.selectedSku.originalPrice || 0;
    const cartItem: CartItem = {
      id: this.selectedSku.id,
      productSpuId: this.productDetail?.id || '',
      productSkuId: this.selectedSku.id,
      name: this.productDetail?.name || '',
      thumbnail: this.selectedSku.image || this.productDetail?.media?.[0] || '',
      variant: variantDisplay,
      price: skuPrice,
      quantity: this.quantity,
      totalPrice: skuPrice * this.quantity,
    };

    console.log('🛒 CartItem to add:', cartItem);
    console.log('🛒 selectedSku:', this.selectedSku);
    console.log(
      '🛒 selectedSku.originalPrice:',
      this.selectedSku.originalPrice
    );
    console.log('🛒 quantity:', this.quantity);
    console.log('🛒 totalPrice calc:', skuPrice * this.quantity);

    if (!isLoggedIn) {
      // Add to local cart for unauthenticated users
      console.log('📱 Adding to local cart...');
      this.cartService.addToLocalCart(cartItem);
      console.log(
        '📱 After adding to local cart, localStorage:',
        localStorage.getItem('local_cart_items')
      );
      this.message.success('Đã thêm vào giỏ hàng của bạn!');
      this.quantity = 1;
      // Open cart preview
      console.log('📖 Opening preview...');
      this.cartPreviewService.openPreview();
      this.cdr.detectChanges();
      return;
    }

    // For authenticated users, add to server cart
    const request = {
      productSkuId: this.selectedSku.id,
      quantity: this.quantity,
    };

    console.log('🛒 Adding to server cart:', request);
    this.cartService.addToCart(request).subscribe({
      next: (response: any) => {
        console.log('✅ Add to cart response:', response);
        if (response.code === 1000) {
          console.log('✅ Product added to cart successfully');
          this.message.success('Đã thêm vào giỏ hàng!');
          // Reset quantity to 1 for next add
          this.quantity = 1;
          // Open cart preview
          console.log('📖 Opening preview...');
          this.cartPreviewService.openPreview();
        } else {
          this.message.error(response.message || 'Thêm vào giỏ hàng thất bại');
        }
      },
      error: (error: any) => {
        console.error('Error adding to cart:', error);
        this.message.error(
          'Lỗi: ' + (error?.error?.message || 'Không thể thêm vào giỏ hàng')
        );
      },
    });
  }

  onBuyNow(): void {
    if (!this.selectedSku) {
      alert('Vui lòng chọn đủ các thuộc tính sản phẩm');
      return;
    }

    // Validate stock before buying
    const skuStock = this.getSkuStock(this.selectedSku);

    // Get current quantity in cart for this SKU (from local)
    let currentCartQuantity = 0;
    const localItems = this.cartService.getLocalCartItems();
    const existingLocalItem = localItems.find(
      item => item.productSkuId === this.selectedSku!.id
    );
    if (existingLocalItem) {
      currentCartQuantity = existingLocalItem.quantity;
    }

    // Check if total quantity (current + new) exceeds stock
    const totalQuantity = currentCartQuantity + this.quantity;
    if (totalQuantity > skuStock) {
      const availableToAdd = Math.max(0, skuStock - currentCartQuantity);
      this.message.error(
        `Không đủ hàng. Bạn đã có ${currentCartQuantity} sản phẩm này. ` +
          `Chỉ có thể thêm tối đa ${availableToAdd} sản phẩm nữa.`
      );
      return;
    }

    // Check if user is authenticated
    const isLoggedIn = this.authService.isAuthenticated();

    if (!isLoggedIn) {
      // Build variant display for unauthenticated users
      const variantParts: string[] = [];
      this.selectedSkuAttrs.forEach((attrId, attrName) => {
        const group = this.groupedSkuAttrs.find(g => g.name === attrName);
        if (group) {
          const attr = group.attrs.find(a => a.id === attrId);
          if (attr) {
            variantParts.push(attr.value);
          }
        }
      });
      const variantDisplay =
        variantParts.length > 0
          ? variantParts.join(' / ')
          : this.selectedSku.skuCode || '';

      const skuPrice = this.selectedSku.originalPrice || 0;
      const cartItem: CartItem = {
        id: this.selectedSku.id,
        productSpuId: this.productDetail?.id || '',
        productSkuId: this.selectedSku.id,
        name: this.productDetail?.name || '',
        thumbnail:
          this.selectedSku.image || this.productDetail?.media?.[0] || '',
        variant: variantDisplay,
        price: skuPrice,
        quantity: this.quantity,
        totalPrice: skuPrice * this.quantity,
      };

      this.cartService.addToLocalCart(cartItem);
      this.router.navigate(['/cart']);
      return;
    }

    const request = {
      productSkuId: this.selectedSku.id,
      quantity: this.quantity,
    };

    this.cartService.addToCart(request).subscribe({
      next: (response: any) => {
        if (response.code === 1000) {
          console.log('✅ Product added to cart and redirecting to checkout');
          // Navigate directly to checkout/cart
          this.router.navigate(['/cart']);
        } else {
          alert(response.message || 'Thêm vào giỏ hàng thất bại');
        }
      },
      error: (error: any) => {
        console.error('Error adding to cart:', error);
        alert(
          'Lỗi: ' + (error?.error?.message || 'Không thể thêm vào giỏ hàng')
        );
      },
    });
  }

  navigateToProduct(productId: string) {
    this.router.navigate(['/product', productId]);
  }

  navigateToCategory(categoryId: string) {
    if (categoryId === '0') {
      // Navigate to main category page
      this.router.navigate(['/category']);
    } else {
      // Navigate with categoryId as query param
      this.router.navigate(['/category'], { queryParams: { categoryId } });
    }
  }
}
