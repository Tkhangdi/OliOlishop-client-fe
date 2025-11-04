import {
  Component,
  OnInit,
  Output,
  EventEmitter,
  Input,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzSliderModule } from 'ng-zorro-antd/slider';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { ProductService } from '../../data-access/api/product.service';
import { Subject, takeUntil } from 'rxjs';

interface Brand {
  id: string;
  name: string;
}

interface FilterParams {
  minPrice: number;
  maxPrice: number;
  brandId?: string;
}

@Component({
  selector: 'app-product-filter',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzSliderModule,
    NzIconModule,
    NzSelectModule,
    NzButtonModule,
    NzSpinModule,
  ],
  templateUrl: './product-filter.component.html',
  styleUrl: './product-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFilterComponent implements OnInit, OnDestroy, OnChanges {
  @Input() selectedCategoryId: string = '';
  @Output() filterChange = new EventEmitter<FilterParams>();

  minPrice = 0;
  maxPrice = 10000000;
  selectedBrandId: string | null = null;

  brands: Brand[] = [];
  loadingBrands = false;
  filterLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (this.selectedCategoryId) {
      this.loadBrandsByCategory();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['selectedCategoryId'] &&
      !changes['selectedCategoryId'].firstChange
    ) {
      // Reset brand selection khi category thay đổi
      this.selectedBrandId = null;
      this.loadBrandsByCategory();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadBrandsByCategory(): void {
    if (!this.selectedCategoryId) {
      this.brands = [];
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
            // result có thể là array hoặc object có chứa array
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
        error: (error: any) => {
          this.brands = [];
          this.loadingBrands = false;
          this.cdr.markForCheck();
        },
      });
  }

  onPriceRangeChange(range: number[]): void {
    if (Array.isArray(range) && range.length === 2) {
      this.minPrice = range[0];
      this.maxPrice = range[1];
      this.cdr.markForCheck();
    }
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

  // Apply filter button
  applyFilters(): void {
    const filters: FilterParams = {
      minPrice: this.minPrice,
      maxPrice: this.maxPrice,
    };

    if (this.selectedBrandId) {
      filters.brandId = this.selectedBrandId;
    }

    this.filterLoading = true;
    this.cdr.markForCheck();

    // Simulate API delay
    setTimeout(() => {
      this.filterChange.emit(filters);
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
