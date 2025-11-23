import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { switchMap } from 'rxjs';
import { mapResponse } from '@ngrx/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { BannerService } from '../api/banner.service';
import { TopProductService } from '../api/top-product.service';
import {
  ApiResponse,
  ResponseRowResult,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';
import { HomeActions } from './home.actions';
import { NotificationService } from '../../../../shared/data-access/service/notification.service';
import { Store } from '@ngrx/store';
import { forkJoin } from 'rxjs';
import { TopProduct } from '../model/top-product.model';

@Injectable({
  providedIn: 'root',
})
export class HomeEffects {
  private actions$ = inject(Actions);
  private readonly store = inject(Store);
  private readonly bannerService = inject(BannerService);
  private readonly topProductService = inject(TopProductService);
  private readonly notification = inject(NotificationService);

  loadBanner$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HomeActions.loadBanner),
      switchMap(({ page, size }) =>
        this.bannerService.getBanner(page, size).pipe(
          mapResponse({
            next: (banner: ApiResponse<ResponseRowResult<BannerResponse>>) =>
              HomeActions.loadBannerSuccess({ banner }),
            error: (errors: HttpErrorResponse) =>
              HomeActions.loadBannerFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  loadBannerById$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HomeActions.loadBannerByID),
      switchMap(({ id }) =>
        this.bannerService.getBannerByID(id).pipe(
          mapResponse({
            next: (banner: ApiResponse<BannerResponse>) =>
              HomeActions.loadBannerByIDSuccess({ banner }),
            error: (errors: HttpErrorResponse) =>
              HomeActions.loadBannerByIDFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  searchBanner$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HomeActions.searchBanner),
      switchMap(({ name, categoryId, page, size }) =>
        this.bannerService.getSearchBanner(page, size, name, categoryId).pipe(
          mapResponse({
            next: (banner: ApiResponse<ResponseRowResult<BannerResponse>>) =>
              HomeActions.searchBannerSuccess({
                banner,
                name,
                categoryId,
              }),
            error: (errors: HttpErrorResponse) =>
              HomeActions.searchBannerFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  loadTopBestSelling$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HomeActions.loadTopBestSelling),
      switchMap(() =>
        this.topProductService.getTopBestSelling().pipe(
          mapResponse({
            next: (response: ApiResponse<TopProduct[]>) =>
              HomeActions.loadTopBestSellingSuccess({ products: response }),
            error: (errors: HttpErrorResponse) =>
              HomeActions.loadTopBestSellingFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  loadTopNewProduct$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HomeActions.loadTopNewProduct),
      switchMap(() =>
        this.topProductService.getTopNewProduct().pipe(
          mapResponse({
            next: (response: ApiResponse<TopProduct[]>) =>
              HomeActions.loadTopNewProductSuccess({ products: response }),
            error: (errors: HttpErrorResponse) =>
              HomeActions.loadTopNewProductFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );
}
