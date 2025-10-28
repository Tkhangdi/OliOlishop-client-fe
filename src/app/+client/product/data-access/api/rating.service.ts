import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { Rating, RatingResponse } from '../model/rating.model';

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
  likeRating(ratingId: string): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/detail/ratings/${ratingId}/like`,
      {}
    );
  }

  /**
   * Unlike a rating
   */
  unlikeRating(ratingId: string): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/detail/ratings/${ratingId}/like`
    );
  }
}
