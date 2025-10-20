import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { REQUIRE_AUTH } from '../../utils/interceptor/interceptors';

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  reNewPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class ChangePasswordService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  changePassword(request: ChangePasswordRequest): Observable<ApiResponse<any>> {
    return this.http
      .post<
        ApiResponse<any>
      >(`${this.API_URL}/auth/change-password`, request, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          console.error('Change Password Error:', error);
          return throwError(() => error);
        })
      );
  }
}
