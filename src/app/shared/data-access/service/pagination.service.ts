import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface PaginationState {
  pageIndex: number;
  pageSize: number;
  total: number;
  loading: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class PaginationService {
  private readonly initialState: PaginationState = {
    pageIndex: 1,
    pageSize: 5,
    total: 0,
    loading: false,
  };

  private paginationState$ = new BehaviorSubject<PaginationState>(
    this.initialState
  );

  get state$(): Observable<PaginationState> {
    return this.paginationState$.asObservable();
  }

  get currentState(): PaginationState {
    return this.paginationState$.value;
  }

  updatePageIndex(pageIndex: number): void {
    this.paginationState$.next({
      ...this.currentState,
      pageIndex,
    });
  }

  updatePageSize(pageSize: number): void {
    this.paginationState$.next({
      ...this.currentState,
      pageSize,
      pageIndex: 1, // Reset về page đầu khi thay đổi pageSize
    });
  }

  updateTotal(total: number): void {
    this.paginationState$.next({
      ...this.currentState,
      total,
    });
  }

  setLoading(loading: boolean): void {
    this.paginationState$.next({
      ...this.currentState,
      loading,
    });
  }

  reset(): void {
    this.paginationState$.next(this.initialState);
  }
}
