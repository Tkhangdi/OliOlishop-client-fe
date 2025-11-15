import {
  Component,
  Input,
  OnChanges,
  OnInit,
  OnDestroy,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Product } from '../data-access/model/product.model';
import { ProductService } from '../data-access/api/product.service';
import { ProductListComponent } from './product-list/product-list.component';
import { ProductPageComponent } from './product-page/product-page.component';

interface Brand {
  id: string;
  name: string;
}

@Component({
  selector: 'app-show-product',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzSpinModule,
    NzEmptyModule,
    NzSelectModule,
    NzButtonModule,
    NzIconModule,
    ProductListComponent,
    ProductPageComponent,
  ],
  templateUrl: './product.component.html',
  styleUrl: './product.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowProductComponent implements OnInit, OnChanges, OnDestroy {
  @Input() selectedCategoryId: string = '';
  @Input() imageSearchResults: any[] = [];

  products: Product[] = [];
  loading = false;
  isImageSearch = false;
  currentPage = 1;
  pageSize = 30;
  total = 0;

  // Filter state
  minPrice = 0;
  maxPrice = 10000000;
  selectedBrandId: string | null = null;

  // Brand data
  brands: Brand[] = [];
  loadingBrands = false;
  filterLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit(): void {
    // DO NOT auto-load products - wait for category selection from parent component
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle image search results
    if (changes['imageSearchResults'] && this.imageSearchResults.length > 0) {
      this.isImageSearch = true;
      this.products = this.imageSearchResults;
      this.total = this.imageSearchResults.length;
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    if (changes['selectedCategoryId']) {
      this.isImageSearch = false;
      this.currentPage = 1;
      this.selectedBrandId = null; // Reset brand filter when category changes
      this.loadBrandsByCategory(); // Load brands for selected category
      this.loadProducts();
    }
  }

  loadProducts(): void {
    // Don't load if no valid categoryId
    if (!this.selectedCategoryId || this.selectedCategoryId.trim() === '') {
      this.products = [];
      this.total = 0;
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.loading = true;
    this.products = []; // Clear previous products
    this.cdr.detectChanges();

    this.productService
      .getProductsByCategory(
        this.selectedCategoryId,
        this.currentPage - 1,
        this.pageSize,
        this.minPrice,
        this.maxPrice,
        this.selectedBrandId || undefined
      )
      .subscribe({
        next: response => {
          this.products = response.result?.content || [];
          this.total = response.result?.totalElements || 0;
          this.loading = false;

          this.cdr.detectChanges();
        },
        error: error => {
          this.products = [];
          this.total = 0;
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadProducts();
  }

  onFilterChange(filters: any): void {
    this.minPrice = filters.minPrice;
    this.maxPrice = filters.maxPrice;
    this.selectedBrandId = filters.brandId;
    this.currentPage = 1; // Reset to first page when filter changes
    this.loadProducts();
  }

  onAddToCart(product: Product): void {
    // Navigate to product detail page
    this.router.navigate(['/product', product.id]);
  }

  // ==================== FILTER METHODS ====================

  loadBrandsByCategory(): void {
    if (!this.selectedCategoryId || this.selectedCategoryId.trim() === '') {
      this.brands = [];
      this.loadingBrands = false;
      return;
    }

    this.loadingBrands = true;
    this.cdr.markForCheck();

    this.productService
      .getBrandsByCategory(this.selectedCategoryId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response && response.result) {
            if (Array.isArray(response.result)) {
              this.brands = response.result;
            } else if (response.result.content) {
              this.brands = response.result.content;
            } else {
              this.brands = response.result;
            }
          } else if (response && Array.isArray(response)) {
            this.brands = response;
          } else {
            this.brands = [];
          }
          this.loadingBrands = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.brands = [];
          this.loadingBrands = false;
          this.cdr.markForCheck();
        },
      });
  }

  loadBrands(): void {
    this.loadingBrands = true;
    this.cdr.markForCheck();

    this.productService
      .getBrands()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response && response.result) {
            if (Array.isArray(response.result)) {
              this.brands = response.result;
            } else if (response.result.content) {
              this.brands = response.result.content;
            } else {
              this.brands = response.result;
            }
          } else if (response && Array.isArray(response)) {
            this.brands = response;
          } else {
            this.brands = [];
          }
          this.loadingBrands = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.brands = [];
          this.loadingBrands = false;
          this.cdr.markForCheck();
        },
      });
  }

  onMinPriceChange(): void {
    if (this.minPrice > this.maxPrice) {
      this.minPrice = this.maxPrice;
    }
    this.cdr.markForCheck();
  }

  onMaxPriceChange(): void {
    if (this.maxPrice < this.minPrice) {
      this.maxPrice = this.minPrice;
    }
    this.cdr.markForCheck();
  }

  onBrandChange(): void {
    this.cdr.markForCheck();
  }

  applyFilters(): void {
    this.filterLoading = true;
    this.cdr.markForCheck();

    // Simulate API delay
    setTimeout(() => {
      this.currentPage = 1; // Reset to first page
      this.loadProducts();
      this.filterLoading = false;
      this.cdr.markForCheck();
    }, 300);
  }

  resetFilters(): void {
    this.minPrice = 0;
    this.maxPrice = 10000000;
    this.selectedBrandId = null;
    this.cdr.markForCheck();
  }
}
