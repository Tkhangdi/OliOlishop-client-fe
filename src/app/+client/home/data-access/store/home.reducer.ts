import { createReducer, on } from '@ngrx/store';
import { initialHomeState } from './home.state';
import { HomeActions } from './home.actions';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';

const updatePagination = (banner: ApiResponse<BannerResponse[]> | null) => {
  const resultLength = banner?.result?.length || 0;
  return {
    totalPages: resultLength > 0 ? 1 : 0,
    pageNumber: 0,
    pageSize: resultLength || 10,
  };
};

export const homeReducer = createReducer(
  initialHomeState,

  // Toggle Modal
  on(HomeActions.toggleBannerModal, state => ({
    ...state,
    isModalOpen: !state.isModalOpen,
  })),

  // Clear Banner Status
  on(HomeActions.clearBannerStatus, state => ({
    ...state,
    isSuccess: false,
    isEdit: false,
    errors: [],
    isModalOpen: false,
  })),

  // Set Edit Mode
  on(HomeActions.setEditMode, (state, { isEdit }) => ({
    ...state,
    isEdit,
  })),

  // Load Banner
  on(HomeActions.loadBanner, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(HomeActions.loadBannerSuccess, (state, { banner }) => ({
    ...state,
    banners: banner?.result?.content || [],
    pagination: banner?.result
      ? {
          totalPages: banner.result.totalPages,
          pageNumber: banner.result.page,
          pageSize: banner.result.size,
        }
      : { totalPages: 0, pageNumber: 0, pageSize: 20 },
    name: undefined,
    categoryId: undefined,
    isLoading: false,
    errors: [],
  })),

  on(HomeActions.loadBannerFailure, (state, { errors }) => ({
    ...state,
    isLoading: false,
    errors: [errors],
    pagination: state.pagination || {
      totalPages: 0,
      pageNumber: 0,
      pageSize: 5,
    },
  })),

  // Load Banner By ID
  on(HomeActions.loadBannerByID, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(HomeActions.loadBannerByIDSuccess, (state, { banner }) => ({
    ...state,
    selectedBanner: banner || null,
    isLoading: false,
    errors: [],
  })),

  on(HomeActions.loadBannerByIDFailure, (state, { errors }) => ({
    ...state,
    isLoading: false,
    errors: [errors],
  })),

  // Search Banner
  on(HomeActions.searchBanner, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(
    HomeActions.searchBannerSuccess,
    (state, { banner, name, categoryId }) => ({
      ...state,
      banners: banner?.result?.content || [],
      pagination: banner?.result
        ? {
            totalPages: banner.result.totalPages,
            pageNumber: banner.result.page,
            pageSize: banner.result.size,
          }
        : { totalPages: 0, pageNumber: 0, pageSize: 20 },
      name,
      categoryId,
      isLoading: false,
      errors: [],
    })
  ),

  on(HomeActions.searchBannerFailure, (state, { errors }) => ({
    ...state,
    isLoading: false,
    errors: [errors],
    pagination: state.pagination || {
      totalPages: 0,
      pageNumber: 0,
      pageSize: 10,
    },
  })),

  // Load Top Products
  on(HomeActions.loadTopBestSelling, state => ({
    ...state,
    topProductsLoading: true,
    topProductsError: null,
  })),

  on(HomeActions.loadTopBestSellingSuccess, (state, { products }) => ({
    ...state,
    topBestSelling: products?.result || [],
    topProductsLoading: false,
  })),

  on(HomeActions.loadTopBestSellingFailure, (state, { errors }) => ({
    ...state,
    topProductsLoading: false,
    topProductsError: errors,
  })),

  on(HomeActions.loadTopNewProduct, state => ({
    ...state,
    topProductsLoading: true,
    topProductsError: null,
  })),

  on(HomeActions.loadTopNewProductSuccess, (state, { products }) => ({
    ...state,
    topNewProduct: products?.result || [],
    topProductsLoading: false,
  })),

  on(HomeActions.loadTopNewProductFailure, (state, { errors }) => ({
    ...state,
    topProductsLoading: false,
    topProductsError: errors,
  }))
);
