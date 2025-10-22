import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
  HttpStatusCode,
} from '@angular/common/http';
import { LocalStorage } from '../../data-access/store';
import { inject } from '@angular/core';
import {
  catchError,
  EMPTY,
  Observable,
  tap,
  throwError,
  switchMap,
  BehaviorSubject,
  take,
  filter,
} from 'rxjs';
import { ResponseResult } from '../../data-access/interface/response.type';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../data-access/api/auth.service';

export const SHOW_LOADING = new HttpContextToken<boolean>(() => true);
export const SHOW_API_MESSAGE = new HttpContextToken<boolean>(() => true);
export const SHOW_API_ERROR_MESSAGE = new HttpContextToken<boolean>(() => true);
export const REQUIRE_AUTH = new HttpContextToken<boolean>(() => true);

// Subject để quản lý trạng thái refresh token (tránh gọi nhiều lần)
const isRefreshing$ = new BehaviorSubject<boolean>(false);

export const interceptors: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const lsStore = inject(LocalStorage);
  const router = inject(Router);
  const authService = inject(AuthService);
  const showLoading = req.context.get(SHOW_LOADING);
  const showApiMessage = req.context.get(SHOW_API_MESSAGE);
  const showApiErrorMessage = req.context.get(SHOW_API_ERROR_MESSAGE);
  // Get token từ localStorage trực tiếp hoặc từ lsStore
  const token =
    localStorage.getItem('client_access_token') || lsStore.get('token');
  const requireAuth = req.context.get(REQUIRE_AUTH);
  const apiDomain = environment.API_DOMAIN;

  if (req.url.includes('profile')) {
    console.log('Profile request - requireAuth:', requireAuth, 'token:', token);
  }

  req = req.clone({
    url: !req.url.includes('http') ? apiDomain + req.url : req.url,
    setHeaders: {
      ...(requireAuth && token ? { Authorization: `Bearer ${token}` } : {}),
      StandardTimeZoneName: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });

  runIf(showLoading, () => {});

  return next(req).pipe(
    tap({
      next: response => {
        if (response.type === HttpEventType.Response) {
          if (response && response.body) {
            const apiType = checkApiType(response);
            if (apiType === 'success') {
              const resp = response.body as ResponseResult<unknown>;
              runIf(
                showApiMessage && !!resp.message && req.method !== 'GET',
                () => {}
              );
            } else if (apiType === 'error') {
              const resp = response.body as ResponseResult<unknown>;
              runIf(!resp.success && !!resp.message, () => {});
            }
          }
        }
      },
      finalize: () => runIf(showLoading, () => {}),
    }),
    catchError(
      (error: HttpErrorResponse, _: Observable<HttpEvent<unknown>>) => {
        const apiError = error.error as ResponseResult<unknown> | Blob | null;

        if (apiError instanceof Blob) {
          apiError.text().then(val => {
            const errors = JSON.parse(val);
            runIf(showApiErrorMessage, () => {});
          });
          return EMPTY;
        }

        // Handle specific error status codes
        if (error.status === HttpStatusCode.InternalServerError) {
          router.navigate(['/500']);
          return EMPTY;
        }

        if (error.status === HttpStatusCode.NotFound) {
          // Nếu là auth endpoint (login/register), throw error để component xử lý
          if (
            req.url.includes('/auth') ||
            req.url.includes('login') ||
            req.url.includes('register')
          ) {
            return throwError(() => error);
          }

          // Các endpoint khác: redirect đến 404
          router.navigate(['/404']);
          return EMPTY;
        }

        if (error.status === HttpStatusCode.Unauthorized) {
          // Nếu là login/register endpoint, throw error để component xử lý
          if (
            req.url.includes('/auth') &&
            (req.url.includes('login') || req.url.includes('register'))
          ) {
            return throwError(() => error);
          }

          // Nếu không phải refresh endpoint, thử refresh token
          if (!req.url.includes('/auth/refresh')) {
            console.log(
              '🔄 401 Error - Attempting to refresh token for:',
              req.url
            );

            // Nếu đã có request refresh đang chạy, đợi nó hoàn tất trước khi retry
            if (!isRefreshing$.value) {
              isRefreshing$.next(true);

              return authService.refreshToken().pipe(
                switchMap(response => {
                  console.log(
                    '✅ Token refreshed successfully, retrying request'
                  );
                  isRefreshing$.next(false);
                  // Lấy token mới
                  const newToken = localStorage.getItem('client_access_token');
                  // Clone request với token mới
                  const newReq = req.clone({
                    setHeaders: {
                      Authorization: `Bearer ${newToken}`,
                    },
                  });
                  // Retry request
                  return next(newReq);
                }),
                catchError(refreshError => {
                  console.log('❌ Token refresh failed, redirecting to login');
                  isRefreshing$.next(false);
                  // Refresh token failed, clear storage và redirect
                  localStorage.removeItem('client_access_token');
                  lsStore.remove('token');
                  router.navigate(['/auth/login']);
                  return EMPTY;
                })
              );
            } else {
              // Đợi refresh token hoàn tất
              return isRefreshing$.pipe(
                filter(isRefreshing => !isRefreshing),
                take(1),
                switchMap(() => {
                  console.log('✅ Token already refreshed, retrying request');
                  const newToken = localStorage.getItem('client_access_token');
                  const newReq = req.clone({
                    setHeaders: {
                      Authorization: `Bearer ${newToken}`,
                    },
                  });
                  return next(newReq);
                }),
                catchError(retryError => {
                  console.log('❌ Retry after refresh failed');
                  router.navigate(['/auth/login']);
                  return EMPTY;
                })
              );
            }
          }

          // Nếu là refresh endpoint mà vẫn 401, logout
          localStorage.removeItem('client_access_token');
          lsStore.remove('token');
          router.navigate(['/auth/login']);
          return EMPTY;
        }

        if (!apiError?.message) {
          return EMPTY;
        }

        return throwError(() => apiError);
      }
    )
  );
};

function runIf(isShowMessage: boolean, func: () => void) {
  if (isShowMessage) {
    func();
  }
}

function checkApiType(
  httpResponse: HttpResponse<unknown>
): 'success' | 'error' {
  return Object.hasOwn(httpResponse.body as object, 'res')
    ? 'error'
    : 'success';
}
