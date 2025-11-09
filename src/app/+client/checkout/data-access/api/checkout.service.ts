import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError, map } from 'rxjs';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';
import {
  CheckoutRequest,
  CheckoutResponse,
  VoucherListResponse,
  CartItemRequest,
  CreateOrderRequest,
  OrderResponse,
} from '../model/checkout.model';

@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  private apiUrl = `${environment.API_DOMAIN}/order`;

  constructor(private http: HttpClient) {}

  /**
   * Call checkout API with cart items and optional voucher/address
   */
  checkout(
    cartItemRequests: CartItemRequest[],
    voucherCode?: string,
    addressId?: string,
    buyFromCart?: boolean
  ): Observable<ApiResponse<CheckoutResponse>> {
    const request: CheckoutRequest = {
      cartItemRequests,
      ...(voucherCode && { voucherCode }),
      ...(addressId && { addressId }),
      ...(buyFromCart !== undefined && { buyFromCart }),
    };

    return this.http.post<ApiResponse<CheckoutResponse>>(
      `${this.apiUrl}/check-out`,
      request,
      {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }

  /**
   * Get available vouchers
   */
  getVouchers(): Observable<ApiResponse<VoucherListResponse>> {
    return this.http.get<ApiResponse<VoucherListResponse>>(
      `${this.apiUrl}/voucher`,
      {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }

  /**
   * Create order in database
   */
  createOrder(
    request: CreateOrderRequest
  ): Observable<ApiResponse<OrderResponse>> {
    return this.http.post<ApiResponse<OrderResponse>>(
      `${this.apiUrl}`,
      request,
      {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }

  /**
   * Get payment URL for VNPAY
   */
  getPaymentUrl(
    orderId: string,
    paymentMethodId: string
  ): Observable<ApiResponse<string>> {
    return this.http.get<ApiResponse<string>>(
      `${environment.API_DOMAIN}/payment/vnpay`,
      {
        params: {
          orderId: orderId,
          paymentMethodId: paymentMethodId,
        },
      }
    );
  }

  /**
   * Handle payment return from VNPAY
   */
  handlePaymentReturn(params: any): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(
      `${environment.API_DOMAIN}/payment/vnpay/return`,
      {
        params: params,
      }
    );
  }
}
