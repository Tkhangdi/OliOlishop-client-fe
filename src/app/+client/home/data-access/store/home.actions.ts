import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  ApiResponse,
  ResponseError,
  ResponseRowResult,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';
import { TopProduct } from '../model/top-product.model';

export const HomeActions = createActionGroup({
  source: 'Banner',
  events: {
    'Set Edit Mode': props<{ isEdit: boolean }>(),
    'Toggle Banner Modal': emptyProps(),
    'Clear Banner Status': emptyProps(),

    // Load Banner
    'Load Banner': props<{ page: number; size: number }>(),
    'Load Banner Success': props<{
      banner: ApiResponse<ResponseRowResult<BannerResponse>> | null;
    }>(),
    'Load Banner Failure': props<{ errors: ResponseError }>(),
    // Load Top Products
    'Load Top Best Selling': emptyProps(),
    'Load Top Best Selling Success': props<{
      products: ApiResponse<TopProduct[]> | null;
    }>(),
    'Load Top Best Selling Failure': props<{ errors: ResponseError }>(),

    'Load Top New Product': emptyProps(),
    'Load Top New Product Success': props<{
      products: ApiResponse<TopProduct[]> | null;
    }>(),
    'Load Top New Product Failure': props<{ errors: ResponseError }>(),

    // Reload Banner
    'Reload Banner': emptyProps(),
    'Reload Top Product Best Selling': emptyProps(),
    'Reload Top Product New Product': emptyProps(),

    // Load Banner By ID
    'Load Banner By ID': props<{ id: string }>(),
    'Load Banner By ID Success': props<{
      banner: ApiResponse<BannerResponse> | null;
    }>(),
    'Load Banner By ID Failure': props<{ errors: ResponseError }>(),

    // Search Banner
    'Search Banner': props<{
      name?: string;
      categoryId?: string;
      page: number;
      size: number;
    }>(),
    'Search Banner Success': props<{
      banner: ApiResponse<ResponseRowResult<BannerResponse>> | null;
      name?: string;
      categoryId?: string;
    }>(),
    'Search Banner Failure': props<{ errors: ResponseError }>(),

    'Set Selected Banner': props<{ banner: BannerResponse }>(),
  },
});
