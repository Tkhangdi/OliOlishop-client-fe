import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Product } from '../../../+client/product/data-access/model/product.model';

export interface CategoryState {
  selectedCategoryId: string;
  currentPage: number;
  minPrice: number;
  maxPrice: number;
  selectedBrandId: string | null;
  preloadedProducts?: Product[];
  totalElements?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root',
})
export class CategoryStateService {
  private categoryStateSubject = new BehaviorSubject<CategoryState | null>(
    null
  );
  public categoryState$ = this.categoryStateSubject.asObservable();
  private readonly STORAGE_KEY = 'categoryState';

  constructor() {
    // Restore from localStorage on init
    this.restoreFromStorage();
  }

  saveCategoryState(state: CategoryState): void {
    this.categoryStateSubject.next(state);
    this.saveToStorage(state);
  }

  getCategoryState(): CategoryState | null {
    const state = this.categoryStateSubject.value;
    return state;
  }

  clearCategoryState(): void {
    this.categoryStateSubject.next(null);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Clear category state when leaving category page (navigate to HOME, etc)
  clearCategoryStateOnNavigation(): void {
    this.categoryStateSubject.next(null);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private saveToStorage(state: CategoryState): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  private restoreFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored);
        this.categoryStateSubject.next(state);
      }
    } catch (e) {}
  }
}
