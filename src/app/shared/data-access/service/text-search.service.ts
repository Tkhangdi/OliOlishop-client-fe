import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface TextSearchData {
  products: any[];
  totalElements: number;
  currentPage?: number;
  query?: string;
}

@Injectable({
  providedIn: 'root',
})
export class TextSearchService {
  private textSearchSubject = new BehaviorSubject<TextSearchData | null>(null);
  public textSearch$ = this.textSearchSubject.asObservable();
  private readonly STORAGE_KEY = 'textSearchState';

  constructor() {
    // Restore from localStorage on init
    this.restoreFromStorage();
  }

  setTextSearchResults(data: TextSearchData): void {
    // Set currentPage: 1 for new search, preserve page for updates
    const hasPreviousState = this.textSearchSubject.value !== null;
    const dataToSave = {
      ...data,
      currentPage: hasPreviousState ? data.currentPage : 1,
    };
    this.textSearchSubject.next(dataToSave);
    this.saveToStorage(dataToSave);
    // Clear image search when doing text search
    localStorage.removeItem('imageSearchState');
  }

  updateCurrentPage(page: number): void {
    const current = this.textSearchSubject.value;
    if (current) {
      const updated = { ...current, currentPage: page };
      this.textSearchSubject.next(updated);
      this.saveToStorage(updated);
    }
  }

  getTextSearchResults(): TextSearchData | null {
    const result = this.textSearchSubject.value;
    return result;
  }

  clearTextSearchResults(): void {
    this.textSearchSubject.next(null);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private saveToStorage(data: TextSearchData): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  private restoreFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.textSearchSubject.next(data);
      }
    } catch (e) {}
  }
}
