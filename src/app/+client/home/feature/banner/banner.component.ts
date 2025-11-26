import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { BannerService } from '../../data-access/api/banner.service';
import { CategoryStateService } from '../../../../shared/data-access/service/category-state.service';
import { selectAllBanners } from '../../data-access/store/home.selector';
import { HomeActions } from '../../data-access/store/home.actions';

import { BannerResponse } from '../../data-access/model/banner.model';

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [CommonModule, NzCarouselModule],
  templateUrl: './banner.component.html',
  styleUrl: './banner.component.scss',
})
export class BannerComponent implements OnInit {
  private router = inject(Router);
  private store = inject(Store);
  private readonly bannerService = inject(BannerService);
  private categoryStateService = inject(CategoryStateService);

  banners$: Observable<BannerResponse[]> = this.store.select(selectAllBanners);

  ngOnInit(): void {
    // Load banners on init
    this.store.dispatch(HomeActions.loadBanner({ page: 0, size: 20 }));
  }

  onBannerClick(banner: BannerResponse) {
    const categoryId = banner?.category?.id;
    if (!categoryId) {
      return;
    }

    this.bannerService.getListProductByBannerID(0, 30, categoryId).subscribe({
      next: response => {
        const products = response?.result?.content || [];
        const total = response?.result?.totalElements || products.length;

        this.categoryStateService.saveCategoryState({
          selectedCategoryId: categoryId,
          currentPage: 1,
          minPrice: 0,
          maxPrice: 0,
          selectedBrandId: null,
          preloadedProducts: products,
          totalElements: total,
          pageSize: 30,
        });

        this.router.navigate(['/category'], { queryParams: { categoryId } });
      },
      error: () => {
        this.categoryStateService.saveCategoryState({
          selectedCategoryId: categoryId,
          currentPage: 1,
          minPrice: 0,
          maxPrice: 0,
          selectedBrandId: null,
        });
        this.router.navigate(['/category'], { queryParams: { categoryId } });
      },
    });
  }

  getImageUrl(imagePath: string): string {
    return this.bannerService.getImageUrl(imagePath);
  }

  trackById(index: number, item: BannerResponse) {
    return item?.id || index;
  }
}
