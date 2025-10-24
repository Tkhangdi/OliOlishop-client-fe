import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CartPreviewService {
  private isOpenSubject = new BehaviorSubject<boolean>(false);

  public isOpen$: Observable<boolean> = this.isOpenSubject.asObservable();

  openPreview(): void {
    this.isOpenSubject.next(true);
  }

  closePreview(): void {
    this.isOpenSubject.next(false);
  }

  togglePreview(): void {
    const newState = !this.isOpenSubject.value;
    this.isOpenSubject.next(newState);
  }

  getCurrentState(): boolean {
    return this.isOpenSubject.value;
  }
}
