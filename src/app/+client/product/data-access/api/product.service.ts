import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductListResult } from '../model/product.model';
import { ProductDetail } from '../model/product-detail.model';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { CacheService } from '../../../../shared/data-access/service/cache.service';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private apiUrl = `${environment.API_DOMAIN}/spu`;
  private brandApiUrl = `${environment.API_DOMAIN}/brand`;
  private readonly PRODUCT_CACHE_TIME = 3 * 60 * 1000; // 3 minutes for products

  constructor(
    private http: HttpClient,
    private cacheService: CacheService
  ) {}

  getProductsByCategory(
    categoryId: string,
    page: number = 0,
    size: number = 30,
    minPrice?: number,
    maxPrice?: number,
    brandId?: string
  ): Observable<ApiResponse<ProductListResult>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    // ALWAYS add categoryId if it's provided and not empty
    if (categoryId && categoryId.trim() !== '') {
      params = params.set('categoryId', categoryId);
    } else {
      // Don't make API call if no valid categoryId
      throw new Error('No valid categoryId provided');
    }

    // Add price filters if provided
    if (minPrice !== undefined) {
      params = params.set('minPrice', minPrice.toString());
    }
    if (maxPrice !== undefined) {
      params = params.set('maxPrice', maxPrice.toString());
    }

    // Add brand filter if provided
    if (brandId) {
      params = params.set('brandId', brandId);
    }

    const finalUrl = `${this.apiUrl}?${params.toString()}`;

    return this.http.get<ApiResponse<ProductListResult>>(this.apiUrl, {
      params,
    });
  }

  getProductDetail(productId: string): Observable<ApiResponse<ProductDetail>> {
    const url = `${this.apiUrl}/detail/${productId}`;
    return this.http.get<ApiResponse<ProductDetail>>(url);
  }

  getBrands(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(this.brandApiUrl);
  }

  getBrandsByCategory(categoryId: string): Observable<ApiResponse<any>> {
    const params = new HttpParams().set('id', categoryId);
    return this.http.get<ApiResponse<any>>(`${this.brandApiUrl}/category`, {
      params,
      context: new HttpContext().set(REQUIRE_AUTH, true),
    });
  }
}
