import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { switchMap } from 'rxjs';
import { mapResponse } from '@ngrx/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { BannerService } from '../api/banner.service';
import {
  ApiResponse,
  ResponseRowResult,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';
import { BannerActions } from './banner.actions';
import { NotificationService } from '../../../../shared/data-access/service/notification.service';
import { Store } from '@ngrx/store';

@Injectable({
  providedIn: 'root',
})
export class BannerEffects {
  private actions$ = inject(Actions);
  private readonly store = inject(Store);
  private readonly bannerService = inject(BannerService);
  private readonly notification = inject(NotificationService);

  loadBanner$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BannerActions.loadBanner),
      switchMap(({ page, size }) =>
        this.bannerService.getBanner(page, size).pipe(
          mapResponse({
            next: (banner: ApiResponse<ResponseRowResult<BannerResponse>>) =>
              BannerActions.loadBannerSuccess({ banner }),
            error: (errors: HttpErrorResponse) =>
              BannerActions.loadBannerFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  loadBannerById$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BannerActions.loadBannerByID),
      switchMap(({ id }) =>
        this.bannerService.getBannerByID(id).pipe(
          mapResponse({
            next: (banner: ApiResponse<BannerResponse>) =>
              BannerActions.loadBannerByIDSuccess({ banner }),
            error: (errors: HttpErrorResponse) =>
              BannerActions.loadBannerByIDFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );

  searchBanner$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BannerActions.searchBanner),
      switchMap(({ name, categoryId, page, size }) =>
        this.bannerService.getSearchBanner(page, size, name, categoryId).pipe(
          mapResponse({
            next: (banner: ApiResponse<ResponseRowResult<BannerResponse>>) =>
              BannerActions.searchBannerSuccess({
                banner,
                name,
                categoryId,
              }),
            error: (errors: HttpErrorResponse) =>
              BannerActions.searchBannerFailure({
                errors: errors?.error ?? errors,
              }),
          })
        )
      )
    )
  );
}
