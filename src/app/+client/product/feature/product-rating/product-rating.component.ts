import {
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzRateModule } from 'ng-zorro-antd/rate';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzImageModule } from 'ng-zorro-antd/image';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Rating } from '../../data-access/model/rating.model';
import { RatingService } from '../../data-access/api/rating.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-product-rating',
  imports: [
    CommonModule,
    FormsModule,
    NzRateModule,
    NzButtonModule,
    NzIconModule,
    NzDividerModule,
    NzEmptyModule,
    NzSpinModule,
    NzPaginationModule,
    NzImageModule,
  ],
  templateUrl: './product-rating.component.html',
  styleUrl: './product-rating.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductRatingComponent implements OnChanges {
  @Input() productId: string = '';

  ratings: Rating[] = [];
  filteredRatings: Rating[] = [];
  paginatedRatings: Rating[] = [];
  averageRating: number = 0;
  selectedStarFilter: number = 0;
  loading: boolean = false;

  // Icon paths
  likeIcon = 'icons/like.png';
  unlikeIcon = 'icons/unlike.png';

  // Pagination
  pageSize: number = 5;
  currentPage: number = 1;
  totalItems: number = 0;

  constructor(
    private ratingService: RatingService,
    private message: NzMessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['productId'] && this.productId) {
      this.loadRatings();
    }
  }

  loadRatings(): void {
    this.loading = true;
    this.cdr.markForCheck();

    this.ratingService.getRatings(this.productId).subscribe({
      next: (response: any) => {
        if (response.code === 1000 && response.result) {
          this.ratings = response.result;
          this.calculateAverageRating();
          this.applyFilter();
        }
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.message.error('Lỗi khi tải đánh giá');
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  calculateAverageRating(): void {
    if (this.ratings.length === 0) {
      this.averageRating = 0;
      return;
    }

    const sum = this.ratings.reduce((total, rating) => total + rating.star, 0);
    this.averageRating = Math.round((sum / this.ratings.length) * 10) / 10;
  }

  countByStars(star: number): number {
    return this.ratings.filter(r => Math.round(r.star) === star).length;
  }

  applyFilter(): void {
    if (this.selectedStarFilter === 0) {
      this.filteredRatings = [...this.ratings];
    } else {
      this.filteredRatings = this.ratings.filter(
        r => Math.round(r.star) === this.selectedStarFilter
      );
    }
    this.totalItems = this.filteredRatings.length;
    this.currentPage = 1;
    this.updatePaginatedRatings();
    this.cdr.markForCheck();
  }

  updatePaginatedRatings(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedRatings = this.filteredRatings.slice(startIndex, endIndex);
    this.cdr.markForCheck();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePaginatedRatings();
  }

  toggleLike(rating: Rating): void {
    if (rating.isLiked) {
      this.ratingService.unlikeRating(this.productId, rating.id).subscribe({
        next: () => {
          rating.isLiked = false;
          rating.likeCount--;
          this.cdr.markForCheck();
          this.message.success('Đã hủy like bình luận');
        },
        error: () => {
          this.message.error('Lỗi khi hủy like bình luận');
        },
      });
    } else {
      this.ratingService.likeRating(this.productId, rating.id).subscribe({
        next: () => {
          rating.isLiked = true;
          rating.likeCount++;
          this.cdr.markForCheck();
          this.message.success('Like bình luận thành công');
        },
        error: () => {
          this.message.error('Lỗi khi like bình luận');
        },
      });
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Hôm qua';
    } else {
      return date.toLocaleDateString('vi-VN');
    }
  }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }
}
