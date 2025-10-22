import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import {
  Observable,
  BehaviorSubject,
  tap,
  catchError,
  throwError,
  delay,
} from 'rxjs';
import { Router } from '@angular/router';
import { LoginRequest, LoginResult } from '../model/login.model';
import {
  RegisterRequest,
  RegisterOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from '../model/register.model';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { REQUIRE_AUTH } from '../../utils/interceptor/interceptors';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly API_URL = environment.API_DOMAIN;
  private readonly TOKEN_KEY = 'client_access_token';
  private readonly USER_KEY = 'client_user_info';

  private currentUserSubject = new BehaviorSubject<any>(
    this.getUserFromStorage()
  );
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor() {}

  login(loginData: LoginRequest): Observable<ApiResponse<LoginResult>> {
    return this.http
      .post<ApiResponse<LoginResult>>(`${this.API_URL}/auth`, loginData)
      .pipe(
        tap(response => {
          console.log('AuthService login response:', response);
          // Kiểm tra response thành công (code 1000)
          if (response.code === 1000 && response.result.authenticated) {
            console.log('Login successful, saving token');
            this.setToken(response.result.accessToken);
            console.log('Token saved:', this.getToken());
            // Tạo thông tin user đơn giản
            const userInfo = {
              username: loginData.username,
              accessToken: response.result.accessToken,
              refreshToken: response.result.refreshToken,
            };
            this.setUser(userInfo);
            this.currentUserSubject.next(userInfo);
            console.log('User info saved, navigating to home');
            // Chuyển hướng đến trang home của client
            this.router.navigate(['/home']);
          } else {
            console.log(
              'Login response code not 1000 or not authenticated',
              response
            );
          }
        }),
        catchError(error => {
          console.error('Login API Error:', error);
          return throwError(() => error);
        })
      );
  }

  logout(): Observable<ApiResponse<any>> {
    const token = this.getToken();
    return this.http
      .post<
        ApiResponse<any>
      >(`${this.API_URL}/auth/logout`, {}, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        tap(() => {
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.USER_KEY);
          this.currentUserSubject.next(null);
          this.router.navigate(['/auth/login']);
        }),
        catchError(error => {
          console.error('Logout API Error:', error);
          // Vẫn clear local storage nếu lỗi
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.USER_KEY);
          this.currentUserSubject.next(null);
          this.router.navigate(['/auth/login']);
          return throwError(() => error);
        })
      );
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  setUser(user: any): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  getUserFromStorage(): any {
    const userStr = localStorage.getItem(this.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): any {
    return this.currentUserSubject.value;
  }

  refreshToken(): Observable<ApiResponse<LoginResult>> {
    return this.http
      .post<
        ApiResponse<LoginResult>
      >(`${this.API_URL}/auth/refresh`, {}, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        tap(response => {
          console.log('AuthService refresh token response:', response);
          if (response.code === 1000 && response.result.accessToken) {
            console.log('Token refresh successful, updating token');
            this.setToken(response.result.accessToken);
            // Update user info nếu cần
            const currentUser = this.getCurrentUser();
            if (currentUser) {
              currentUser.accessToken = response.result.accessToken;
              this.setUser(currentUser);
              this.currentUserSubject.next(currentUser);
            }
          }
        }),
        catchError(error => {
          console.error('Refresh Token API Error:', error);
          // Nếu refresh token hết hạn, logout
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.USER_KEY);
          this.currentUserSubject.next(null);
          this.router.navigate(['/auth/login']);
          return throwError(() => error);
        })
      );
  }

  // Register methods
  registerSendOtp(
    registerData: RegisterRequest
  ): Observable<RegisterOtpResponse> {
    return this.http
      .post<RegisterOtpResponse>(
        `${this.API_URL}/auth/register/send-otp`,
        registerData
      )
      .pipe(
        catchError(error => {
          console.error('Register Send OTP Error:', error);
          return throwError(() => error);
        })
      );
  }

  verifyOtp(verifyData: VerifyOtpRequest): Observable<VerifyOtpResponse> {
    return this.http
      .post<VerifyOtpResponse>(`${this.API_URL}/auth/register`, verifyData)
      .pipe(
        catchError(error => {
          console.error('Verify OTP Error:', error);
          return throwError(() => error);
        })
      );
  }
}
