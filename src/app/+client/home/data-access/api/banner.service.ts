import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';
import { HttpParamsUtil } from '../../../../shared/data-access/service/httpParamsUtil.service';
import {
  ApiResponse,
  ResponseRowResult,
} from '../../../../shared/data-access/interface/response.type';
import { BannerResponse } from '../model/banner.model';

@Injectable({
  providedIn: 'root',
})
export class BannerService {
  private readonly http = inject(HttpClient);
  private readonly httpParamsUtil = inject(HttpParamsUtil);

  getBanner(
    page: number = 0,
    size: number = 20
  ): Observable<ApiResponse<ResponseRowResult<BannerResponse>>> {
    const httpParams = this.httpParamsUtil.buildParams({
      page,
      size,
    });
    return this.http.get<ApiResponse<ResponseRowResult<BannerResponse>>>(
      '/banner',
      {
        params: httpParams,
      }
    );
  }

  getSearchBanner(
    page: number = 0,
    size: number = 20,
    name?: string,
    categoryId?: string
  ): Observable<ApiResponse<ResponseRowResult<BannerResponse>>> {
    const httpParams = this.httpParamsUtil.buildParams({
      page,
      size,
      name,
      categoryId,
    });
    return this.http.get<ApiResponse<ResponseRowResult<BannerResponse>>>(
      '/banner',
      {
        params: httpParams,
      }
    );
  }

  getBannerByID(bannerId: string): Observable<ApiResponse<BannerResponse>> {
    return this.http.get<ApiResponse<BannerResponse>>(`/banner/${bannerId}`);
  }
}
