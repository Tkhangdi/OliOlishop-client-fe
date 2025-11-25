import {
  PaginationInfo,
  ApiResponse,
  ResponseError,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';
import { TopProduct } from '../model/top-product.model';

export interface HomeState {
  banners: BannerResponse[];
  topBestSelling: TopProduct[];
  topNewProduct: TopProduct[];
  selectedBanner: ApiResponse<BannerResponse> | null;
  pagination: PaginationInfo | null;
  isEdit: boolean;
  isLoading: boolean;
  isSuccess: boolean;
  isModalOpen: boolean;
  name?: string;
  categoryId?: string;
  errors: ResponseError[];
  bannersLoading: boolean;
  productsLoading: boolean;
}

export const initialHomeState: HomeState = {
  banners: [],
  topBestSelling: [],
  topNewProduct: [],
  selectedBanner: null,
  pagination: null,
  isEdit: false,
  isLoading: false,
  isSuccess: false,
  isModalOpen: false,
  name: undefined,
  categoryId: undefined,
  errors: [],
  bannersLoading: false,
  productsLoading: false,
};
