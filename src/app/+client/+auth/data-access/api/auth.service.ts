import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import {
  Observable,
  BehaviorSubject,
  tap,
  catchError,
  throwError,
  delay,
  Subject,
} from 'rxjs';
import { Router } from '@angular/router';
import { LoginRequest, LoginResult } from '../model/login.model';
import {
  RegisterRequest,
  RegisterOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from '../model/register.model';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly API_URL = environment.API_DOMAIN;
  private readonly TOKEN_KEY = 'client_access_token';
  private readonly REFRESH_TOKEN_KEY = 'client_refresh_token';
  private readonly USER_KEY = 'client_user_info';

  private currentUserSubject = new BehaviorSubject<any>(
    this.getUserFromStorage()
  );
  public currentUser$ = this.currentUserSubject.asObservable();
  // Expose currentUserSubject for interceptor
  get currentUserSubject$() {
    return this.currentUserSubject;
  }

  // Subject để cancel pending requests khi logout
  private logoutSignal$ = new Subject<void>();
  get logoutSignal() {
    return this.logoutSignal$;
  }

  constructor() {}

  login(loginData: LoginRequest): Observable<ApiResponse<LoginResult>> {
    return this.http
      .post<ApiResponse<LoginResult>>(`${this.API_URL}/auth`, loginData)
      .pipe(
        tap(response => {
          // Kiểm tra response thành công (code 1000)
          if (response.code === 1000 && response.result?.authenticated) {
            this.setToken(response.result.accessToken);
            // Tạo thông tin user với id
            const userInfo = {
              id: loginData.username,
              username: loginData.username,
              accessToken: response.result.accessToken,
              refreshToken: response.result.refreshToken,
            };
            this.setUser(userInfo);
            this.currentUserSubject.next(userInfo);
            // Chuyển hướng đến trang home của client
            this.router.navigate(['/home']);
          }
        }),
        catchError(error => {
          return throwError(() => error);
        })
      );
  }

  logout(): Observable<ApiResponse<any>> {
    const token = this.getToken();
    // Emit logout signal để cancel pending requests
    this.logoutSignal$.next();

    return this.http
      .post<
        ApiResponse<any>
      >(`${this.API_URL}/auth/logout`, {}, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        tap(() => {
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.REFRESH_TOKEN_KEY);
          localStorage.removeItem(this.USER_KEY);
          this.currentUserSubject.next(null);
          // Complete logoutSignal và tạo mới để lần login tiếp theo không bị ảnh hưởng
          this.logoutSignal$.complete();
          this.logoutSignal$ = new Subject<void>();
          this.router.navigate(['/auth/login']);
        }),
        catchError(error => {
          // Vẫn clear local storage và emit null nếu lỗi
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.REFRESH_TOKEN_KEY);
          localStorage.removeItem(this.USER_KEY);
          this.currentUserSubject.next(null);
          // Complete logoutSignal và tạo mới
          this.logoutSignal$.complete();
          this.logoutSignal$ = new Subject<void>();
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

  setRefreshToken(refreshToken: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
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

  // Update current user info (dùng khi profile được update)
  updateCurrentUser(updatedUser: any): void {
    const currentUser = this.currentUserSubject.value;
    if (currentUser) {
      const mergedUser = { ...currentUser, ...updatedUser };
      this.setUser(mergedUser);
      this.currentUserSubject.next(mergedUser);
    }
  }

  refreshToken(): Observable<ApiResponse<LoginResult>> {
    return this.http
      .post<ApiResponse<LoginResult>>(
        `${this.API_URL}/auth/refresh`,
        {}, // Empty body - backend sẽ lấy refresh token từ cookie
        {
          context: new HttpContext().set(REQUIRE_AUTH, false), // ← KHÔNG gửi Authorization header
          withCredentials: true, // ← Gửi kèm cookie
        }
      )
      .pipe(
        tap(response => {
          if (response.code === 1000 && response.result?.accessToken) {
            this.setToken(response.result.accessToken);
            if (response.result.refreshToken) {
              this.setRefreshToken(response.result.refreshToken);
            }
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
          // Nếu refresh token hết hạn, logout
          localStorage.removeItem(this.TOKEN_KEY);
          localStorage.removeItem(this.REFRESH_TOKEN_KEY);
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
          return throwError(() => error);
        })
      );
  }

  verifyOtp(verifyData: VerifyOtpRequest): Observable<VerifyOtpResponse> {
    return this.http
      .post<VerifyOtpResponse>(`${this.API_URL}/auth/register`, verifyData)
      .pipe(
        catchError(error => {
          return throwError(() => error);
        })
      );
  }
}
