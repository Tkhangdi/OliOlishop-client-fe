import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSpinModule } from 'ng-zorro-antd/spin';

export interface TextSearchFilterState {
  minPrice: number;
  maxPrice: number;
}

@Component({
  selector: 'app-text-search-filter',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzSpinModule,
  ],
  templateUrl: './text-search-filter.component.html',
  styleUrl: './text-search-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.Default,
})
export class TextSearchFilterComponent {
  @Input() minPrice = 0;
  @Input() maxPrice = 10000000;
  @Input() isLoading = false;

  @Output() minPriceChange = new EventEmitter<number>();
  @Output() maxPriceChange = new EventEmitter<number>();
  @Output() filterApply = new EventEmitter<TextSearchFilterState>();
  @Output() filterReset = new EventEmitter<void>();

  constructor(private cdr: ChangeDetectorRef) {}

  onMinPriceChange(): void {
    if (this.minPrice > this.maxPrice) {
      this.minPrice = this.maxPrice;
    }
  }

  onMaxPriceChange(): void {
    if (this.maxPrice < this.minPrice) {
      this.maxPrice = this.minPrice;
    }
  }

  onApplyFilter(): void {
    this.filterApply.emit({
      minPrice: this.minPrice,
      maxPrice: this.maxPrice,
    });
  }

  onResetFilter(): void {
    this.minPrice = 0;
    this.maxPrice = 10000000;
    this.filterReset.emit();
  }
}
