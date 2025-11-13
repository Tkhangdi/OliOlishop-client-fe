import { createFeatureSelector, createSelector } from '@ngrx/store';
import { BannerState } from './banner.state';

export const selectedBannerState = createFeatureSelector<BannerState>('banner');

export const selectBannerSearchParams = createSelector(
  selectedBannerState,
  state => ({
    name: state.name,
    categoryId: state.categoryId,
  })
);

export const selectSelectedBanner = createSelector(
  selectedBannerState,
  (state: BannerState) => state.selectedBanner
);

export const selectAllBanners = createSelector(
  selectedBannerState,
  (state: BannerState) => state.banners
);

export const selectedBannerLoading = createSelector(
  selectedBannerState,
  (state: BannerState) => state.isLoading
);

export const selectedBannerError = createSelector(
  selectedBannerState,
  (state: BannerState) => state.errors
);

export const selectedBannerEditMode = createSelector(
  selectedBannerState,
  (state: BannerState) => state.isEdit
);

export const selectedBannerSuccess = createSelector(
  selectedBannerState,
  (state: BannerState) => state.isSuccess
);

export const selectBannerPagination = createSelector(
  selectedBannerState,
  (state: BannerState) => state.pagination
);

export const selectIsBannerModalOpen = createSelector(
  selectedBannerState,
  (state: BannerState) => state.isModalOpen
);
