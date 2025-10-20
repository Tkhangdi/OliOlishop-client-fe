import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CartPreviewService {
  private isOpenSubject = new BehaviorSubject<boolean>(false);

  public isOpen$: Observable<boolean> = this.isOpenSubject.asObservable();

  openPreview(): void {
    console.log(
      '🎯 CartPreviewService: openPreview called, current state:',
      this.isOpenSubject.value
    );
    this.isOpenSubject.next(true);
  }

  closePreview(): void {
    console.log('🎯 CartPreviewService: closePreview called');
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
