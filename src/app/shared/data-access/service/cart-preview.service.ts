import { Injectable, signal, computed } from '@angular/core';
import { BehaviorSubject, Observable, interval } from 'rxjs';
import { CartService } from '../../../+client/cart/data-access/api/cart.service';
import { CartItem } from '../../../+client/cart/data-access/model/cart.model';
import { AuthService } from '../../../+client/+auth/data-access/api/auth.service';

@Injectable({
  providedIn: 'root',
})
export class CartPreviewService {
  private isOpenSubject = new BehaviorSubject<boolean>(false);

  public isOpen$: Observable<boolean> = this.isOpenSubject.asObservable();

  cartItems = signal<CartItem[]>([]);
  cartCount = computed(() => {
    const items = this.cartItems();
    return items.length;
  });

  constructor(
    private cartService: CartService,
    private authService: AuthService
  ) {
    this.init();
  }

  private init(): void {
    // Subscribe to user changes
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.loadServerCart();
      } else {
        this.loadLocalCart();
      }
    });

    // Poll local cart every 500ms when not logged in (fallback for local storage changes)
    interval(500).subscribe(() => {
      if (!this.authService.getCurrentUser()) {
        this.loadLocalCart();
      }
    });

    // Also listen to storage events (for other tabs)
    window.addEventListener('storage', e => {
      if (
        e.key === this.cartService['LOCAL_CART_KEY'] &&
        !this.authService.getCurrentUser()
      ) {
        this.loadLocalCart();
      }
    });
  }

  private loadServerCart(): void {
    this.cartService.getCart().subscribe({
      next: res =>
        this.cartItems.set(
          res.code === 1000 && res.result?.cartItems ? res.result.cartItems : []
        ),
      error: () => this.cartItems.set([]),
    });
  }

  private loadLocalCart(): void {
    const items = this.cartService.getLocalCartItems();
    this.cartItems.set(items);
  }

  refreshCart(): void {
    this.authService.getCurrentUser()
      ? this.loadServerCart()
      : this.loadLocalCart();
  }

  openPreview(): void {
    this.isOpenSubject.next(true);
  }
  closePreview(): void {
    this.isOpenSubject.next(false);
  }
  togglePreview(): void {
    this.isOpenSubject.next(!this.isOpenSubject.value);
  }
  getCurrentState(): boolean {
    return this.isOpenSubject.value;
  }
}
