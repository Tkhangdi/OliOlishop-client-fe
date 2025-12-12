import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ImageSearchData {
  products: any[];
  totalElements: number;
  currentPage?: number;
  searchImageUrl?: string; // URL of the original search image (blob URL)
}

@Injectable({
  providedIn: 'root',
})
export class ImageSearchService {
  private imageSearchSubject = new BehaviorSubject<ImageSearchData | null>(
    null
  );
  public imageSearch$ = this.imageSearchSubject.asObservable();
  private readonly STORAGE_KEY = 'imageSearchState';

  constructor() {
    // Restore from localStorage on init
    this.restoreFromStorage();
  }

  setImageSearchResults(data: ImageSearchData): void {
    // Only set currentPage: 1 if we're doing a new search (no previous state)
    const hasPreviousState = this.imageSearchSubject.value !== null;
    const dataToSave = {
      ...data,
      currentPage: hasPreviousState ? data.currentPage : 1,
    };
    this.imageSearchSubject.next(dataToSave);
    this.saveToStorage(dataToSave);
    // Clear text search when doing image search
    localStorage.removeItem('textSearchState');
  }

  updateCurrentPage(page: number): void {
    const current = this.imageSearchSubject.value;
    if (current) {
      const updated = { ...current, currentPage: page };
      this.imageSearchSubject.next(updated);
      this.saveToStorage(updated);
    }
  }

  getImageSearchResults(): ImageSearchData | null {
    const result = this.imageSearchSubject.value;
    return result;
  }

  clearImageSearchResults(): void {
    this.imageSearchSubject.next(null);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private saveToStorage(data: ImageSearchData): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  private restoreFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.imageSearchSubject.next(data);
      }
    } catch (e) {}
  }
}
