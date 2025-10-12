import { Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiryTime: number;
}

@Injectable({
  providedIn: 'root',
})
export class CacheService {
  private cache = new Map<string, CacheEntry<any>>();
  private readonly DEFAULT_CACHE_TIME = 5 * 60 * 1000; // 5 minutes

  constructor() {
    // Clean expired cache every 10 minutes
    setInterval(() => this.cleanExpiredCache(), 10 * 60 * 1000);
  }

  /**
   * Get data from cache if valid, otherwise return null
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if cache has expired
    if (Date.now() > entry.expiryTime) {
      this.cache.delete(key);
      console.log('🗑️ Cache expired and removed:', key);
      return null;
    }

    console.log('✅ Cache hit:', key);
    return entry.data;
  }

  /**
   * Set data in cache with optional custom expiry time
   */
  set<T>(key: string, data: T, cacheTimeMs?: number): void {
    const expiryTime = Date.now() + (cacheTimeMs || this.DEFAULT_CACHE_TIME);

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiryTime,
    });

    console.log(
      '💾 Cache set:',
      key,
      'expires in',
      (cacheTimeMs || this.DEFAULT_CACHE_TIME) / 1000,
      'seconds'
    );
  }

  /**
   * Remove specific cache entry
   */
  remove(key: string): void {
    this.cache.delete(key);
    console.log('🗑️ Cache removed:', key);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    console.log('🗑️ All cache cleared');
  }

  /**
   * Get or set pattern - check cache first, if miss then execute function and cache result
   */
  getOrSet<T>(
    key: string,
    dataFunction: () => Observable<T>,
    cacheTimeMs?: number
  ): Observable<T> {
    const cachedData = this.get<T>(key);

    if (cachedData !== null) {
      return of(cachedData);
    }

    return dataFunction().pipe(tap(data => this.set(key, data, cacheTimeMs)));
  }

  /**
   * Clean expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiryTime) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log('🧹 Cleaned', removedCount, 'expired cache entries');
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): { totalEntries: number; cacheSize: string } {
    const totalEntries = this.cache.size;
    const cacheSize = new Blob([JSON.stringify([...this.cache])]).size;

    return {
      totalEntries,
      cacheSize: (cacheSize / 1024).toFixed(2) + ' KB',
    };
  }

  /**
   * Generate cache key for API calls
   */
  generateApiKey(endpoint: string, params?: any): string {
    const paramString = params ? JSON.stringify(params) : '';
    return `api_${endpoint}_${paramString}`;
  }

  /**
   * Generate cache key for images
   */
  generateImageKey(imagePath: string): string {
    return `image_${imagePath}`;
  }
}
