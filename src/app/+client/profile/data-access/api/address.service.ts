import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError, map } from 'rxjs';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';
import {
  Address,
  CreateAddressRequest,
  Province,
  District,
  Ward,
} from '../model/address.model';

@Injectable({
  providedIn: 'root',
})
export class AddressService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  /**
   * Lấy danh sách địa chỉ của user
   */
  getAddresses(): Observable<ApiResponse<Address[]>> {
    return this.http
      .get<
        ApiResponse<any[]>
      >(`${this.API_URL}/customer/address`, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        map(response => {
          // Map API response: isDefault -> default
          if (response.result && Array.isArray(response.result)) {
            response.result = response.result.map(addr => ({
              ...addr,
              default:
                addr.isDefault !== undefined ? addr.isDefault : addr.default,
            }));
          }
          return response as ApiResponse<Address[]>;
        }),
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Tạo địa chỉ mới
   */
  createAddress(
    address: CreateAddressRequest
  ): Observable<ApiResponse<Address>> {
    return this.http
      .post<
        ApiResponse<Address>
      >(`${this.API_URL}/customer/address`, address, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Cập nhật địa chỉ
   */
  updateAddress(
    id: string,
    address: CreateAddressRequest
  ): Observable<ApiResponse<Address>> {
    return this.http
      .put<
        ApiResponse<Address>
      >(`${this.API_URL}/customer/address/${id}`, address, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Xóa địa chỉ
   */
  deleteAddress(id: string): Observable<ApiResponse<any>> {
    return this.http
      .delete<
        ApiResponse<any>
      >(`${this.API_URL}/customer/address/${id}`, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Lấy danh sách tỉnh thành (gọi từ backend)
   */
  getProvinces(): Observable<ApiResponse<Province[]>> {
    return this.http
      .get<
        ApiResponse<Province[]>
      >(`${this.API_URL}/locations/provinces`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Lấy danh sách quận huyện (gọi từ backend)
   */
  getDistricts(provinceId: number): Observable<ApiResponse<District[]>> {
    return this.http
      .get<
        ApiResponse<District[]>
      >(`${this.API_URL}/locations/provinces/${provinceId}/districts`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Lấy danh sách xã phường (gọi từ backend)
   */
  getWards(districtId: number): Observable<ApiResponse<Ward[]>> {
    return this.http
      .get<
        ApiResponse<Ward[]>
      >(`${this.API_URL}/locations/districts/${districtId}/wards`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  /**
   * Workaround: Lấy province, district, ward info từ wardId
   * (backend should ideally return this info with address)
   */
  getLocationByWardId(
    wardId: string
  ): Observable<{ provinceId: string; districtId: string }> {
    // Lấy all provinces, mỗi province lấy districts, mỗi district lấy wards
    // Tìm ward matching wardId, trả về province+district IDs
    return new Observable(subscriber => {
      this.getProvinces().subscribe({
        next: provincesResponse => {
          const provinces = provincesResponse.result || [];
          let remainingProvinces = provinces.length;
          let found = false;

          if (provinces.length === 0) {
            subscriber.error(new Error('No provinces found'));
            return;
          }

          provinces.forEach(province => {
            if (found) return;
            this.getDistricts(parseInt(province.id)).subscribe({
              next: districtsResponse => {
                const districts = districtsResponse.result || [];
                let remainingDistricts = districts.length;

                if (districts.length === 0) {
                  remainingProvinces--;
                  if (remainingProvinces === 0 && !found) {
                    subscriber.error(new Error(`Ward ${wardId} not found`));
                  }
                  return;
                }

                districts.forEach(district => {
                  if (found) return;
                  this.getWards(parseInt(district.id)).subscribe({
                    next: wardsResponse => {
                      const wards = wardsResponse.result || [];
                      const matchingWard = wards.find(w => w.id === wardId);
                      if (matchingWard) {
                        found = true;
                        subscriber.next({
                          provinceId: province.id,
                          districtId: district.id,
                        });
                        subscriber.complete();
                      }
                      remainingDistricts--;
                      if (remainingDistricts === 0 && !found) {
                        remainingProvinces--;
                        if (remainingProvinces === 0) {
                          subscriber.error(
                            new Error(`Ward ${wardId} not found`)
                          );
                        }
                      }
                    },
                    error: error => {
                      remainingDistricts--;
                      if (remainingDistricts === 0 && !found) {
                        remainingProvinces--;
                        if (remainingProvinces === 0) {
                          subscriber.error(error);
                        }
                      }
                    },
                  });
                });
              },
              error: error => {
                remainingProvinces--;
                if (remainingProvinces === 0 && !found) {
                  subscriber.error(error);
                }
              },
            });
          });
        },
        error: error => subscriber.error(error),
      });
    });
  }
}
