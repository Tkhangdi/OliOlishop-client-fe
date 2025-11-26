import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { TopProduct } from '../model/top-product.model';

@Injectable({
  providedIn: 'root',
})
export class TopProductService {
  private readonly http = inject(HttpClient);

  getTopBestSelling(): Observable<ApiResponse<TopProduct[]>> {
    return this.http.get<ApiResponse<TopProduct[]>>(`/spu/best-selling`);
  }

  getTopNewProduct(): Observable<ApiResponse<TopProduct[]>> {
    return this.http.get<ApiResponse<TopProduct[]>>(`/spu/new-product`);
  }
}
