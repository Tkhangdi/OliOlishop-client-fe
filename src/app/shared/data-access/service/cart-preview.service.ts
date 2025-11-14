import { Injectable, signal, computed } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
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
  cartCount = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.quantity, 0)
  );

  constructor(
    private cartService: CartService,
    private authService: AuthService
  ) {
    this.init();
  }

  private init(): void {
    this.authService.currentUser$.subscribe(user => {
      if (user) this.loadServerCart();
      else this.loadLocalCart();
    });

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
    this.cartItems.set(this.cartService.getLocalCartItems());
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
