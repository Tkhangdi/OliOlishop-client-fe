import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductListResult } from '../model/product.model';
import { ProductDetail } from '../model/product-detail.model';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { CacheService } from '../service/cache.service';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private apiUrl = `${environment.API_DOMAIN}/spu`;
  private readonly PRODUCT_CACHE_TIME = 3 * 60 * 1000; // 3 minutes for products

  constructor(
    private http: HttpClient,
    private cacheService: CacheService
  ) {}

  getProductsByCategory(
    categoryId: string,
    page: number = 0,
    size: number = 30
  ): Observable<ApiResponse<ProductListResult>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    // ALWAYS add categoryId if it's provided and not empty
    if (categoryId && categoryId.trim() !== '') {
      params = params.set('categoryId', categoryId);
      console.log(
        '🎯 ProductService - Adding categoryId to params:',
        categoryId
      );
    } else {
      console.log(
        '⚠️ ProductService - No valid categoryId provided, will return empty result'
      );
      // Don't make API call if no valid categoryId
      throw new Error('No valid categoryId provided');
    }

    const finalUrl = `${this.apiUrl}?${params.toString()}`;
    console.log('📡 ProductService - Final API URL:', finalUrl);
    console.log('📄 ProductService - Page:', page, 'Size:', size);

    return this.http.get<ApiResponse<ProductListResult>>(this.apiUrl, {
      params,
    });
  }

  getProductDetail(productId: string): Observable<ApiResponse<ProductDetail>> {
    const url = `${this.apiUrl}/detail/${productId}`;
    console.log('📡 ProductService - Getting product detail:', url);
    return this.http.get<ApiResponse<ProductDetail>>(url);
  }
}
