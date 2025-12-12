import {
  Component,
  Input,
  OnChanges,
  OnInit,
  OnDestroy,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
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
import { ImageSearchService } from '../../../shared/data-access/service/image-search.service';
import { TextSearchService } from '../../../shared/data-access/service/text-search.service';
import { CategoryStateService } from '../../../shared/data-access/service/category-state.service';
import { TextSearchFilterComponent } from './text-search-filter/text-search-filter.component';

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
    TextSearchFilterComponent,
  ],
  templateUrl: './product.component.html',
  styleUrl: './product.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowProductComponent implements OnInit, OnChanges, OnDestroy {
  @Input() selectedCategoryId: string = '';
  @Input() imageSearchResults: any[] = [];
  @Input() textSearchResults: any[] = [];
  @Input() savedCategoryState: any = null; // Receive saved state directly

  products: Product[] = [];
  loading = false;
  isImageSearch = false;
  isTextSearch = false; // Track if currently showing text search results
  currentPage = 1;
  pageSize = 30;
  total = 0;
  imageSearchAllResults: any[] = []; // Store all results for pagination

  // Filter state
  minPrice = 0;
  maxPrice = 10000000;
  selectedBrandId: string | null = null;

  // Text search filter state
  textSearchMinPrice = 0;
  textSearchMaxPrice = 10000000;
  textSearchAllResults: any[] = []; // Store original text search results

  // Image search filter state
  imageSearchMinPrice = 0;
  imageSearchMaxPrice = 10000000;
  imageSearchOriginalResults: any[] = []; // Store original image search results

  // Brand data
  brands: Brand[] = [];
  loadingBrands = false;
  filterLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private imageSearchService: ImageSearchService,
    private textSearchService: TextSearchService,
    private categoryStateService: CategoryStateService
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
      this.isTextSearch = false; // Clear text search flag
      this.imageSearchOriginalResults = this.imageSearchResults; // Store original results
      this.imageSearchAllResults = this.imageSearchResults;
      this.total = this.imageSearchResults.length;
      // Reset image search filter state
      this.imageSearchMinPrice = 0;
      this.imageSearchMaxPrice = 10000000;
      // Restore previous page if available
      const previousState = this.imageSearchService.getImageSearchResults();
      this.currentPage = previousState?.currentPage || 1;
      this.pageSize = 21; // 21 products per page for image search
      this.updateImageSearchProducts();
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    // Handle text search results
    if (changes['textSearchResults'] && this.textSearchResults.length > 0) {
      this.isImageSearch = false;
      this.isTextSearch = true; // Set text search flag
      this.textSearchAllResults = this.textSearchResults; // Store original results
      this.imageSearchAllResults = this.textSearchResults;
      this.total = this.textSearchResults.length;
      // Reset text search filter state
      this.textSearchMinPrice = 0;
      this.textSearchMaxPrice = 10000000;
      // Restore previous page if available
      const previousState = this.textSearchService.getTextSearchResults();
      this.currentPage = previousState?.currentPage || 1;
      this.pageSize = 30; // 30 products per page for text search
      this.updateTextSearchProducts();
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    if (changes['selectedCategoryId']) {
      // Check if we still have image search data in service
      const imageSearchState = this.imageSearchService.getImageSearchResults();
      if (imageSearchState && imageSearchState.products.length > 0) {
        return;
      }

      // Check if we still have text search data in service
      const textSearchState = this.textSearchService.getTextSearchResults();
      if (textSearchState && textSearchState.products.length > 0) {
        return;
      }

      this.isImageSearch = false;
      this.isTextSearch = false; // Clear text search flag when switching to category
      this.pageSize = 30; // Reset to 30 for category view

      // Check if there's a saved state passed from parent component (signal)
      const savedState =
        this.savedCategoryState || this.categoryStateService.getCategoryState();
      if (
        savedState &&
        savedState.selectedCategoryId === this.selectedCategoryId
      ) {
        // Restore pagination/filters
        this.currentPage = savedState.currentPage;
        this.minPrice = savedState.minPrice;
        this.maxPrice =
          savedState.maxPrice && savedState.maxPrice > 0
            ? savedState.maxPrice
            : 10000000;
        this.selectedBrandId = savedState.selectedBrandId;

        // If preloaded products exist for this category, use them and avoid
        // refetching from API immediately.
        if (
          savedState.preloadedProducts &&
          savedState.preloadedProducts.length
        ) {
          this.products = savedState.preloadedProducts.slice(
            (this.currentPage - 1) * this.pageSize,
            (this.currentPage - 1) * this.pageSize + this.pageSize
          );
          this.total =
            savedState.totalElements || savedState.preloadedProducts.length;
          this.loading = false;
          this.cdr.detectChanges();
          // Still load brands to populate filters
          this.loadBrandsByCategory();
          return;
        }
      } else {
        this.currentPage = 1;
        this.selectedBrandId = null; // Reset brand filter when category changes
        this.minPrice = 0;
        this.maxPrice = 10000000;
      }

      this.loadBrandsByCategory(); // Load brands for selected category
      this.loadProducts();
    }
  }

  private updateImageSearchProducts(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.products = this.imageSearchAllResults.slice(startIndex, endIndex);
  }

  private updateTextSearchProducts(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.products = this.imageSearchAllResults.slice(startIndex, endIndex);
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

    const effectiveMaxPrice =
      this.maxPrice && this.maxPrice > 0 ? this.maxPrice : 10000000;

    this.productService
      .getProductsByCategory(
        this.selectedCategoryId,
        this.currentPage - 1,
        this.pageSize,
        this.minPrice,
        effectiveMaxPrice,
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
    if (this.isImageSearch) {
      this.updateImageSearchProducts();
      // Update service to remember current page
      this.imageSearchService.updateCurrentPage(page);
    } else if (this.textSearchResults.length > 0) {
      this.updateTextSearchProducts();
      // Update service to remember current page
      this.textSearchService.updateCurrentPage(page);
    } else {
      this.loadProducts();
      // Save category state when page changes
      this.saveCategoryState();
    }
  }

  onFilterChange(filters: any): void {
    this.minPrice = filters.minPrice;
    this.maxPrice = filters.maxPrice;
    this.selectedBrandId = filters.brandId;
    this.currentPage = 1; // Reset to first page when filter changes
    this.loadProducts();
    // Save state after filter changes
    this.saveCategoryState();
  }

  onAddToCart(product: Product): void {
    // Save current category state before navigating to product detail
    this.saveCategoryState();
    // Navigate to product detail page
    this.router.navigate(['/product', product.id]);
  }

  private saveCategoryState(): void {
    // Only save if NOT in search mode (image or text)
    if (
      !this.isImageSearch &&
      this.textSearchResults.length === 0 &&
      this.selectedCategoryId
    ) {
      this.categoryStateService.saveCategoryState({
        selectedCategoryId: this.selectedCategoryId,
        currentPage: this.currentPage,
        minPrice: this.minPrice,
        maxPrice: this.maxPrice,
        selectedBrandId: this.selectedBrandId,
      });
    }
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

  // ==================== TEXT SEARCH FILTER METHODS ====================

  applyTextSearchFilter(filterState: any): void {
    this.filterLoading = true;
    this.cdr.markForCheck();

    // Simulate API delay
    setTimeout(() => {
      this.textSearchMinPrice = filterState.minPrice;
      this.textSearchMaxPrice = filterState.maxPrice;

      // Filter text search results locally - use minPrice/maxPrice from product
      const filtered = this.textSearchAllResults.filter(product => {
        // Product has minPrice and maxPrice properties
        const productMinPrice = product.minPrice ?? 0;
        const productMaxPrice = product.maxPrice ?? 0;

        // Check if product price range overlaps with filter range
        return (
          productMaxPrice >= this.textSearchMinPrice &&
          productMinPrice <= this.textSearchMaxPrice
        );
      });

      // Update imageSearchAllResults with filtered data
      this.imageSearchAllResults = filtered;
      this.total = filtered.length;
      this.currentPage = 1; // Reset to first page
      this.updateTextSearchProducts();
      this.filterLoading = false;
      this.cdr.markForCheck();
    }, 300);
  }

  resetTextSearchFilter(): void {
    this.textSearchMinPrice = 0;
    this.textSearchMaxPrice = 10000000;

    // Restore original text search results
    this.imageSearchAllResults = this.textSearchAllResults;
    this.total = this.textSearchAllResults.length;
    this.currentPage = 1;
    this.updateTextSearchProducts();
    this.cdr.markForCheck();
  }

  // ==================== IMAGE SEARCH FILTER METHODS ====================

  applyImageSearchFilter(filterState: any): void {
    this.filterLoading = true;
    this.cdr.markForCheck();

    // Simulate API delay
    setTimeout(() => {
      this.imageSearchMinPrice = filterState.minPrice;
      this.imageSearchMaxPrice = filterState.maxPrice;

      // Filter image search results locally - use minPrice/maxPrice from product
      const filtered = this.imageSearchOriginalResults.filter(product => {
        // Product has minPrice and maxPrice properties
        const productMinPrice = product.minPrice ?? 0;
        const productMaxPrice = product.maxPrice ?? 0;

        // Check if product price range overlaps with filter range
        return (
          productMaxPrice >= this.imageSearchMinPrice &&
          productMinPrice <= this.imageSearchMaxPrice
        );
      });

      // Update imageSearchAllResults with filtered data
      this.imageSearchAllResults = filtered;
      this.total = filtered.length;
      this.currentPage = 1; // Reset to first page
      this.updateImageSearchProducts();
      this.filterLoading = false;
      this.cdr.markForCheck();
    }, 300);
  }

  resetImageSearchFilter(): void {
    this.imageSearchMinPrice = 0;
    this.imageSearchMaxPrice = 10000000;

    // Restore original image search results
    this.imageSearchAllResults = this.imageSearchOriginalResults;
    this.total = this.imageSearchOriginalResults.length;
    this.currentPage = 1;
    this.updateImageSearchProducts();
    this.cdr.markForCheck();
  }
}
