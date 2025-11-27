import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';
import { OrderStatus, OrderListResult, Order } from '../model/order.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  /**
   * Lấy danh sách các trạng thái đơn hàng
   */
  getOrderStatuses(): Observable<ApiResponse<OrderStatus[]>> {
    return this.http
      .get<ApiResponse<OrderStatus[]>>(`${this.API_URL}/order/order-statuses`, {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      })
      .pipe(
        catchError(error => {
          console.error('Error fetching order statuses:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Lấy danh sách đơn hàng theo trạng thái
   * @param statusList - Danh sách các status code. Nếu là mảng rỗng thì gửi status nhưng để rỗng
   * @param page - Trang (default: 0)
   * @param size - Kích thước trang (default: 10)
   */
  getOrdersByStatus(
    statusList: string[] | 'all',
    page: number = 0,
    size: number = 10
  ): Observable<ApiResponse<OrderListResult>> {
    let url = `${this.API_URL}/order?page=${page}&size=${size}`;

    // Nếu statusList là mảng (kể cả rỗng), thêm các status vào
    if (Array.isArray(statusList)) {
      if (statusList.length === 0) {
        // Mảng rỗng = trạng thái "Tất cả" → gửi status nhưng để rỗng
        url += `&status=`;
      } else {
        // Mảng có status → thêm từng status
        statusList.forEach(status => {
          url += `&status=${status}`;
        });
      }
    }

    console.log('Calling API:', url);

    return this.http
      .get<ApiResponse<OrderListResult>>(url, {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      })
      .pipe(
        catchError(error => {
          console.error('Error fetching orders:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Hủy đơn hàng
   * @param orderId - ID của đơn hàng
   * @param paymentMethodId - ID của phương thức thanh toán (e.g., PM_VNPAY)
   */
  cancelOrder(
    orderId: string,
    paymentMethodId: string = 'PM_VNPAY'
  ): Observable<ApiResponse<string>> {
    const body = {
      orderId,
      paymentMethodId,
    };

    return this.http
      .post<ApiResponse<string>>(`${this.API_URL}/order/cancel-order`, body, {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      })
      .pipe(
        catchError(error => {
          console.error('Error canceling order:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Lấy chi tiết đơn hàng theo ID
   * @param orderId - ID của đơn hàng
   */
  getOrderById(orderId: string): Observable<ApiResponse<Order>> {
    return this.http
      .get<ApiResponse<Order>>(`${this.API_URL}/order/${orderId}`, {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      })
      .pipe(
        catchError(error => {
          console.error('Error fetching order by id:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Xác nhận đã nhận được hàng
   * @param orderId - ID của đơn hàng
   */
  confirmReceived(orderId: string): Observable<ApiResponse<any>> {
    return this.http
      .patch<ApiResponse<any>>(
        `${this.API_URL}/order/${orderId}/delivered`,
        {},
        {
          context: new HttpContext().set(REQUIRE_AUTH, true),
        }
      )
      .pipe(
        catchError(error => {
          console.error('Error confirming received:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Tạo đánh giá sản phẩm
   * @param ratingData - Dữ liệu đánh giá
   * @param files - File ảnh (optional)
   */
  createRating(
    ratingData: {
      orderItemId: string;
      productSpuId: string;
      star: number;
      comment: string;
    },
    files?: File[]
  ): Observable<ApiResponse<any>> {
    // Gửi payload dưới dạng 1 field 'request' chứa Blob JSON (giống Postman: upload file JSON)
    const formData = new FormData();

    const payload = {
      orderItemId: ratingData.orderItemId,
      productSpuId: ratingData.productSpuId,
      star: ratingData.star,
      comment: ratingData.comment,
    };

    // Thêm field 'request' dưới dạng Blob JSON (tạo file JSON ảo từ payload)
    const requestBlob = new Blob([JSON.stringify(payload)], {
      type: 'application/json',
    });
    formData.append('request', requestBlob, 'ratingRequest.json');

    console.log(
      '=== createRating (FormData with request as JSON Blob File) ==='
    );
    console.log('request payload:', payload);

    // Thêm files - chỉ append nếu có file thực sự
    if (files && files.length > 0) {
      console.log('Adding files:', files.length);
      files.forEach((file, index) => {
        formData.append('files', file);
        console.log(`File ${index}:`, file.name, 'size:', file.size);
      });
    } else {
      console.log('No files to add');
    }

    return this.http
      .post<ApiResponse<any>>(`${this.API_URL}/order/rating`, formData, {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      })
      .pipe(
        catchError(error => {
          console.error('Error creating rating:', error);
          return throwError(() => error);
        })
      );
  }
}
