import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiResponse } from '../interface/response.type';
import { environment } from '../../../../environments/environment';
import { REQUIRE_AUTH } from '../../utils/interceptor/interceptors';

export interface ProfileInfo {
  username: string;
  email: string;
  phoneNumber: string;
  customerResponse: {
    customerId: string;
    name: string | null;
    dob: string | null;
    gender: string | null;
    loyaltyPoints: number | null;
    image: string | null;
  };
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  getProfile(): Observable<ApiResponse<ProfileInfo>> {
    return this.http
      .get<
        ApiResponse<ProfileInfo>
      >(`${this.API_URL}/auth/profile`, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          console.error('Get Profile Error:', error);
          return throwError(() => error);
        })
      );
  }

  updateProfile(formData: FormData): Observable<ApiResponse<any>> {
    return this.http
      .put<
        ApiResponse<any>
      >(`${this.API_URL}/auth/update-account`, formData, { context: new HttpContext().set(REQUIRE_AUTH, true) })
      .pipe(
        catchError(error => {
          console.error('Update Profile Error:', error);
          return throwError(() => error);
        })
      );
  }
}
