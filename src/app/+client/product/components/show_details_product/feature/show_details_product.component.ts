import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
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
import { ProductService } from '../../../../../shared/data-access/api/product.service';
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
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
    const hasStock = matchingSku.stock === undefined || matchingSku.stock > 0;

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

  formatPrice(price: number): string {
    return `${price.toLocaleString('vi-VN')}₫`;
  }

  onAddToCart(): void {
    console.log('Add to cart clicked');
    // TODO: Implement add to cart functionality
  }

  onBuyNow(): void {
    console.log('Buy now clicked');
    // TODO: Implement buy now functionality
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
