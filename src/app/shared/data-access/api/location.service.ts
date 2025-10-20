import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Province {
  ProvinceID: number;
  ProvinceName: string;
  Code?: string;
  Status?: number;
}

export interface District {
  DistrictID: number;
  ProvinceID: number;
  DistrictName: string;
  Status?: number;
}

export interface Ward {
  WardCode: string;
  DistrictID: number;
  WardName: string;
}

@Injectable({
  providedIn: 'root',
})
export class LocationService {
  private provinces$ = new BehaviorSubject<Province[]>([]);
  private districts$ = new BehaviorSubject<District[]>([]);
  private wards$ = new BehaviorSubject<Ward[]>([]);

  constructor(private http: HttpClient) {
    // Don't load data in constructor - load on demand when needed
  }

  /**
   * Load all location data from JSON files (on demand only)
   */
  private loadAllData(): void {
    console.log('[LocationService] Loading location data...');

    this.http
      .get<Province[]>('/oliolishop/assets/location/ghn_provinces.json')
      .subscribe({
        next: data => {
          console.log('[LocationService] Provinces loaded:', data.length);
          this.provinces$.next(data);
        },
        error: error => {
          console.error('[LocationService] Error loading provinces:', error);
        },
      });

    this.http
      .get<District[]>('/oliolishop/assets/location/ghn_districts.json')
      .subscribe({
        next: data => {
          console.log('[LocationService] Districts loaded:', data.length);
          this.districts$.next(data);
        },
        error: error => {
          console.error('[LocationService] Error loading districts:', error);
        },
      });

    this.http
      .get<Ward[]>('/oliolishop/assets/location/ghn_wards.json')
      .subscribe({
        next: data => {
          console.log('[LocationService] Wards loaded:', data.length);
          this.wards$.next(data);
        },
        error: error => {
          console.error('[LocationService] Error loading wards:', error);
        },
      });
  }

  /**
   * Get all provinces
   */
  getProvinces(): Observable<Province[]> {
    return this.provinces$.asObservable();
  }

  /**
   * Get districts by province
   */
  getDistrictsByProvince(provinceId: number): Observable<District[]> {
    return this.districts$
      .asObservable()
      .pipe(
        map(districts => districts.filter(d => d.ProvinceID === provinceId))
      );
  }

  /**
   * Get wards by district
   */
  getWardsByDistrict(districtId: number): Observable<Ward[]> {
    return this.wards$
      .asObservable()
      .pipe(map(wards => wards.filter(w => w.DistrictID === districtId)));
  }
}
