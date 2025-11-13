import {
  PaginationInfo,
  ApiResponse,
  ResponseError,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';

export interface BannerState {
  banners: BannerResponse[];
  selectedBanner: ApiResponse<BannerResponse> | null;
  pagination: PaginationInfo | null;
  isEdit: boolean;
  isLoading: boolean;
  isSuccess: boolean;
  isModalOpen: boolean;
  name?: string;
  categoryId?: string;
  errors: ResponseError[];
}

export const initialBannerState: BannerState = {
  banners: [],
  selectedBanner: null,
  pagination: null,
  isEdit: false,
  isLoading: false,
  isSuccess: false,
  isModalOpen: false,
  name: undefined,
  categoryId: undefined,
  errors: [],
};
