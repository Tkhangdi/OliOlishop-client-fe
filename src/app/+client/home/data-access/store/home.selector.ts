import { createFeatureSelector, createSelector } from '@ngrx/store';
import { HomeState } from './home.state';

export const selectedBannerState = createFeatureSelector<HomeState>('home');

export const selectBannerSearchParams = createSelector(
  selectedBannerState,
  state => ({
    name: state.name,
    categoryId: state.categoryId,
  })
);

export const selectSelectedBanner = createSelector(
  selectedBannerState,
  (state: HomeState) => state.selectedBanner
);

export const selectAllBanners = createSelector(
  selectedBannerState,
  (state: HomeState) => state.banners
);

export const selectedBannerLoading = createSelector(
  selectedBannerState,
  (state: HomeState) => state.isLoading
);

export const selectedBannerError = createSelector(
  selectedBannerState,
  (state: HomeState) => state.errors
);

export const selectedBannerEditMode = createSelector(
  selectedBannerState,
  (state: HomeState) => state.isEdit
);

export const selectedBannerSuccess = createSelector(
  selectedBannerState,
  (state: HomeState) => state.isSuccess
);

export const selectBannerPagination = createSelector(
  selectedBannerState,
  (state: HomeState) => state.pagination
);

export const selectIsBannerModalOpen = createSelector(
  selectedBannerState,
  (state: HomeState) => state.isModalOpen
);

export const selectTopBestSelling = createSelector(
  selectedBannerState,
  state => state.topBestSelling
);

export const selectTopNewProduct = createSelector(
  selectedBannerState,
  state => state.topNewProduct
);

export const selectTopProductsLoading = createSelector(
  selectedBannerState,
  state => state.productsLoading
);

export const selectTopProductsError = createSelector(
  selectedBannerState,
  state => state.errors
);
