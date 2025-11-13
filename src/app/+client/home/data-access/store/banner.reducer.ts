import { createReducer, on } from '@ngrx/store';
import { initialBannerState } from './banner.state';
import { BannerActions } from './banner.actions';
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

export const bannerReducer = createReducer(
  initialBannerState,

  // Toggle Modal
  on(BannerActions.toggleBannerModal, state => ({
    ...state,
    isModalOpen: !state.isModalOpen,
  })),

  // Clear Banner Status
  on(BannerActions.clearBannerStatus, state => ({
    ...state,
    isSuccess: false,
    isEdit: false,
    errors: [],
    isModalOpen: false,
  })),

  // Set Edit Mode
  on(BannerActions.setEditMode, (state, { isEdit }) => ({
    ...state,
    isEdit,
  })),

  // Load Banner
  on(BannerActions.loadBanner, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(BannerActions.loadBannerSuccess, (state, { banner }) => ({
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

  on(BannerActions.loadBannerFailure, (state, { errors }) => ({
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
  on(BannerActions.loadBannerByID, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(BannerActions.loadBannerByIDSuccess, (state, { banner }) => ({
    ...state,
    selectedBanner: banner || null,
    isLoading: false,
    errors: [],
  })),

  on(BannerActions.loadBannerByIDFailure, (state, { errors }) => ({
    ...state,
    isLoading: false,
    errors: [errors],
  })),

  // Search Banner
  on(BannerActions.searchBanner, state => ({
    ...state,
    isLoading: true,
    errors: [],
  })),

  on(
    BannerActions.searchBannerSuccess,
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

  on(BannerActions.searchBannerFailure, (state, { errors }) => ({
    ...state,
    isLoading: false,
    errors: [errors],
    pagination: state.pagination || {
      totalPages: 0,
      pageNumber: 0,
      pageSize: 10,
    },
  }))
);
