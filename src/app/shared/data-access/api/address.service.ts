import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { REQUIRE_AUTH } from '../../utils/interceptor/interceptors';

export interface Address {
  id: string;
  name: string;
  phoneNumber: string;
  detailAddress: string;
  default: boolean;
}

export interface CreateAddressRequest {
  wardId: string;
  detailAddress: string;
  phoneNumber: string;
  name: string;
  isDefault: string | boolean;
}

export interface Province {
  ProvinceID: number;
  ProvinceName: string;
  Code?: string;
  IsEnable?: number;
  Status?: number;
}

export interface District {
  DistrictID: number;
  ProvinceID: number;
  DistrictName: string;
  Code?: string;
  Type?: number;
  IsEnable?: number;
  Status?: number;
}

export interface Ward {
  WardCode: string;
  DistrictID: number;
  WardName: string;
  IsEnable?: number;
  Status?: number;
}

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
        ApiResponse<Address[]>
      >(`${this.API_URL}/customer/address`, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          console.error('Get Addresses Error:', error);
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
          console.error('Create Address Error:', error);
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
          console.error('Update Address Error:', error);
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
          console.error('Delete Address Error:', error);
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
      >(`${this.API_URL}/ghn/provinces`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          console.error('Get Provinces Error:', error);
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
      >(`${this.API_URL}/ghn/districts?province_id=${provinceId}`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          console.error('Get Districts Error:', error);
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
      >(`${this.API_URL}/ghn/wards?district_id=${districtId}`, { context: new HttpContext().set(REQUIRE_AUTH, false) })
      .pipe(
        catchError(error => {
          console.error('Get Wards Error:', error);
          return throwError(() => error);
        })
      );
  }
}
