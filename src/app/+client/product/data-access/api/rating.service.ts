import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { Rating, RatingResponse } from '../model/rating.model';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';

@Injectable({
  providedIn: 'root',
})
export class RatingService {
  private apiUrl = `${environment.API_DOMAIN}/spu`;

  constructor(private http: HttpClient) {}

  /**
   * Get ratings for a product
   */
  getRatings(spuId: string): Observable<RatingResponse> {
    return this.http.get<RatingResponse>(
      `${this.apiUrl}/detail/${spuId}/ratings`
    );
  }

  /**
   * Like a rating
   */
  likeRating(productId: string, ratingId: string): Observable<any> {
    const formData = new FormData();
    formData.append('ratingId', ratingId);

    return this.http.post<any>(
      `${this.apiUrl}/detail/${productId}/ratings/like`,
      formData,
      {
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }

  /**
   * Unlike a rating
   */
  unlikeRating(productId: string, ratingId: string): Observable<any> {
    const formData = new FormData();
    formData.append('ratingId', ratingId);

    return this.http.delete<any>(
      `${this.apiUrl}/detail/${productId}/ratings/like`,
      {
        body: formData,
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }
}
