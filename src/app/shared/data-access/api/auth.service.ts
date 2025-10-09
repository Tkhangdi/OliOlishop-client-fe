import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { LoginRequest } from '../model/login.model';
import { environment } from '../../../../environments/environment';

export interface LoginResponse {
  code: number;
  message: string;
  result: {
    authenticated: boolean;
    accessToken: string;
    refreshToken: string;
  };
  status: number;
}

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

  login(loginData: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.API_URL}/auth`, loginData)
      .pipe(
        tap(response => {
          // Kiểm tra response thành công (code 1000)
          if (response.code === 1000 && response.result.authenticated) {
            this.setToken(response.result.accessToken);
            // Tạo thông tin user đơn giản
            const userInfo = {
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
          console.error('Login API Error:', error);
          return throwError(() => error);
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.router.navigate(['/oliolishop/auth/login']);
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
}
