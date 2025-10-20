import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';

export interface SendOtpRequest {
  email: string;
  type: string; // RESET_PASSWORD
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  type: string; // RESET_PASSWORD
}

export interface ResetPasswordRequest {
  email: string;
  newPassword: string;
  reNewPassword: string;
  type: string; // RESET_PASSWORD
}

@Injectable({
  providedIn: 'root',
})
export class ResetPasswordService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  sendOtp(request: SendOtpRequest): Observable<ApiResponse<any>> {
    return this.http
      .post<ApiResponse<any>>(`${this.API_URL}/auth/send-otp`, request)
      .pipe(
        catchError(error => {
          console.error('Send OTP Error:', error);
          return throwError(() => error);
        })
      );
  }

  verifyOtp(request: VerifyOtpRequest): Observable<ApiResponse<any>> {
    return this.http
      .post<ApiResponse<any>>(`${this.API_URL}/auth/verify-otp`, request)
      .pipe(
        catchError(error => {
          console.error('Verify OTP Error:', error);
          return throwError(() => error);
        })
      );
  }

  resetPassword(request: ResetPasswordRequest): Observable<ApiResponse<any>> {
    return this.http
      .post<ApiResponse<any>>(`${this.API_URL}/auth/reset-password`, request)
      .pipe(
        catchError(error => {
          console.error('Reset Password Error:', error);
          return throwError(() => error);
        })
      );
  }
}
