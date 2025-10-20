import {
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Product } from '../../../../../shared/data-access/model/product.model';
import { ProductService } from '../../../../../shared/data-access/api/product.service';
import { environment } from '../../../../../../environments/environment';
import { ProductFilterComponent } from './product_filter/product-filter.component';

@Component({
  selector: 'app-show-product',
  standalone: true,
  imports: [
    CommonModule,
    NzCardModule,
    NzGridModule,
    NzPaginationModule,
    NzSpinModule,
    NzEmptyModule,
    NzIconModule,
    ProductFilterComponent,
  ],
  templateUrl: './show_product.component.html',
  styleUrl: './show_product.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowProductComponent implements OnInit, OnChanges {
  @Input() selectedCategoryId: string = '';

  products: Product[] = [];
  loading = false;
  imageLoaded = true; // Track image loading state
  currentPage = 1;
  pageSize = 30;
  total = 0;

  // Filter state
  minPrice = 0;
  maxPrice = 10000000;
  selectedBrandId: string | undefined = undefined;

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log(
      '🚀 ShowProductComponent initialized with selectedCategoryId:',
      this.selectedCategoryId
    );
    // DO NOT auto-load products - wait for category selection from parent component
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedCategoryId']) {
      console.log('Loading products for category:', this.selectedCategoryId);
      this.currentPage = 1;
      this.loadProducts();
    }
  }

  loadProducts(): void {
    console.log('🔍 Loading products for category:', this.selectedCategoryId);

    // Don't load if no valid categoryId
    if (!this.selectedCategoryId || this.selectedCategoryId.trim() === '') {
      console.log('⚠️ No valid categoryId, skipping product load');
      this.products = [];
      this.total = 0;
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    console.log('📄 Page:', this.currentPage - 1, 'Size:', this.pageSize);

    this.loading = true;
    this.products = []; // Clear previous products
    this.cdr.detectChanges();

    // Debug: Log the exact API call being made
    const apiParams = {
      categoryId: this.selectedCategoryId,
      page: this.currentPage - 1,
      size: this.pageSize,
      minPrice: this.minPrice,
      maxPrice: this.maxPrice,
      brandId: this.selectedBrandId,
    };
    console.log('🌐 API call parameters:', apiParams);

    this.productService
      .getProductsByCategory(
        this.selectedCategoryId,
        this.currentPage - 1,
        this.pageSize,
        this.minPrice,
        this.maxPrice,
        this.selectedBrandId
      )
      .subscribe({
        next: response => {
          console.log('✅ Products API response:', response);
          console.log('📦 Products array:', response.result.content);
          console.log('📊 Total elements:', response.result.totalElements);
          console.log('📄 Current page:', response.result.page);
          console.log('📏 Page size:', response.result.size);

          this.products = response.result.content || [];
          this.total = response.result.totalElements || 0;
          this.loading = false;

          console.log('🏪 Final products in component:', this.products);
          console.log('📈 Products length:', this.products.length);

          this.cdr.detectChanges();
        },
        error: error => {
          console.error('❌ Error loading products:', error);
          this.products = [];
          this.total = 0;
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onPageChange(page: number): void {
    console.log('Page changed to:', page);
    this.currentPage = page;
    this.loadProducts();
  }

  onFilterChange(filters: any): void {
    console.log('🔍 Filter changed:', filters);
    this.minPrice = filters.minPrice;
    this.maxPrice = filters.maxPrice;
    this.selectedBrandId = filters.brandId;
    this.currentPage = 1; // Reset to first page when filter changes
    this.loadProducts();
  }

  onAddToCart(product: Product): void {
    console.log('Buy now clicked for product:', product);
    // Navigate to product detail page
    this.router.navigate(['/product', product.id]);
  }

  onImageLoad(event: Event): void {
    console.log('✅ Image loaded successfully');
    this.imageLoaded = true;
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      console.log('❌ Image failed to load, using fallback');
      target.src = 'assets/images/no-image.svg';
      this.imageLoaded = true; // Stop loading spinner
    }
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }

    // Image path from API is relative like "gang-tay-nam/141129832_0.jpg"
    // Build full API URL: http://localhost:8080/oliolishop/api/image/{imagePath}
    const fullImageUrl = `${environment.API_DOMAIN}/image/${imagePath}`;
    console.log('🖼️ Image URL:', fullImageUrl);
    return fullImageUrl;
  }

  formatPrice(minPrice: number, maxPrice: number): string {
    if (minPrice === maxPrice) {
      return `${minPrice.toLocaleString('vi-VN')}đ`;
    }
    return `${minPrice.toLocaleString('vi-VN')}đ - ${maxPrice.toLocaleString('vi-VN')}đ`;
  }
}
