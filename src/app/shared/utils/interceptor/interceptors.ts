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
import { catchError, EMPTY, Observable, tap, throwError } from 'rxjs';
import { ResponseResult } from '../../data-access/interface/response.type';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';

export const SHOW_LOADING = new HttpContextToken<boolean>(() => true);
export const SHOW_API_MESSAGE = new HttpContextToken<boolean>(() => true);
export const SHOW_API_ERROR_MESSAGE = new HttpContextToken<boolean>(() => true);
export const REQUIRE_AUTH = new HttpContextToken<boolean>(() => true);

export const interceptors: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const lsStore = inject(LocalStorage);
  const router = inject(Router);
  const showLoading = req.context.get(SHOW_LOADING);
  const showApiMessage = req.context.get(SHOW_API_MESSAGE);
  const showApiErrorMessage = req.context.get(SHOW_API_ERROR_MESSAGE);
  const token = lsStore.get('token');
  const requireAuth = req.context.get(REQUIRE_AUTH);
  const apiDomain = environment.API_DOMAIN;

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
          router.navigate(['/404']);
          return EMPTY;
        }

        if (error.status === HttpStatusCode.Unauthorized) {
          // Clear token and redirect to login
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
