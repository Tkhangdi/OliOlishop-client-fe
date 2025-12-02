import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PolicyResponse } from '../model/polici.model';
import { environment } from '../../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PoliceyService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  /**
   * Get all policies
   */
  getAllPolicies(): Observable<PolicyResponse> {
    return this.http.get<PolicyResponse>(`${this.API_URL}/policy`);
  }

  /**
   * Get policy PDF by item name
   */
  getPolicyPdf(item: string): Observable<Blob> {
    return this.http.get(`${this.API_URL}/policy/${item}/pdf`, {
      responseType: 'blob',
    });
  }
}
