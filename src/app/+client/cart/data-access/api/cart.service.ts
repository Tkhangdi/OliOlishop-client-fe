import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, from, forkJoin } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { ApiResponse } from '../../../../shared/data-access/interface/response.type';
import { environment } from '../../../../../environments/environment';
import { REQUIRE_AUTH } from '../../../../shared/utils/interceptor/interceptors';
import { AddToCartRequest, CartItem, CartResponse } from '../model/cart.model';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private apiUrl = `${environment.API_DOMAIN}/cart`;
  private readonly LOCAL_CART_KEY = 'local_cart_items';

  constructor(private http: HttpClient) {}

  /**
   * Add item to cart
   */
  addToCart(request: AddToCartRequest): Observable<ApiResponse<CartResponse>> {
    return this.http.post<ApiResponse<CartResponse>>(
      `${this.apiUrl}`,
      request,
      { context: new HttpContext().set(REQUIRE_AUTH, true) }
    );
  }

  /**
   * Get cart items
   */
  getCart(): Observable<ApiResponse<CartResponse>> {
    return this.http.get<ApiResponse<CartResponse>>(this.apiUrl, {
      context: new HttpContext().set(REQUIRE_AUTH, true),
    });
  }

  /**
   * Update cart item quantity
   */
  updateCartItem(
    cartItemId: string,
    quantity: number
  ): Observable<ApiResponse<CartResponse>> {
    return this.http.put<ApiResponse<CartResponse>>(
      this.apiUrl,
      {},
      {
        params: {
          cartItemId: cartItemId,
          number: quantity.toString(),
        },
        context: new HttpContext().set(REQUIRE_AUTH, true),
      }
    );
  }

  /**
   * Remove item from cart
   */
  removeFromCart(cartItemId: string): Observable<ApiResponse<CartResponse>> {
    const url = `${this.apiUrl}/item`;
    return this.http.delete<ApiResponse<CartResponse>>(url, {
      params: { cartItemId },
      context: new HttpContext().set(REQUIRE_AUTH, true),
    });
  }

  /**
   * Clear entire cart
   */
  clearCart(): Observable<ApiResponse<CartResponse>> {
    return this.http.delete<ApiResponse<CartResponse>>(this.apiUrl, {
      context: new HttpContext().set(REQUIRE_AUTH, true),
    });
  }

  /**
   * Local cart management for unauthenticated users
   */

  /**
   * Get local cart items from localStorage
   */
  getLocalCartItems(): CartItem[] {
    const localCart = localStorage.getItem(this.LOCAL_CART_KEY);
    return localCart ? JSON.parse(localCart) : [];
  }

  /**
   * Add item to local cart (for unauthenticated users)
   */
  addToLocalCart(item: CartItem): void {
    const localCart = this.getLocalCartItems();

    // Check if item already exists
    const existingIndex = localCart.findIndex(
      cartItem => cartItem.productSkuId === item.productSkuId
    );

    if (existingIndex > -1) {
      // Update quantity if exists
      localCart[existingIndex].quantity += item.quantity;
      localCart[existingIndex].totalPrice =
        localCart[existingIndex].price * localCart[existingIndex].quantity;
    } else {
      // Add new item
      localCart.push(item);
    }

    localStorage.setItem(this.LOCAL_CART_KEY, JSON.stringify(localCart));
  }

  /**
   * Clear all local cart items
   */
  clearLocalCart(): void {
    localStorage.removeItem(this.LOCAL_CART_KEY);
  }

  /**
   * Remove item from local cart
   */
  removeFromLocalCart(itemId: string): void {
    const localCart = this.getLocalCartItems();
    const filteredCart = localCart.filter(
      item => String(item.id) !== String(itemId)
    );
    localStorage.setItem(this.LOCAL_CART_KEY, JSON.stringify(filteredCart));
  }

  /**
   * Update item quantity in local cart
   */
  updateLocalCartItem(itemId: string, newQuantity: number): void {
    const localCart = this.getLocalCartItems();
    const item = localCart.find(
      cartItem => String(cartItem.id) === String(itemId)
    );

    if (item) {
      item.quantity = newQuantity;
      item.totalPrice = item.price * newQuantity;
      localStorage.setItem(this.LOCAL_CART_KEY, JSON.stringify(localCart));
    }
  }

  /**
   * Sync local cart to server (when user logs in)
   * Adds all items from local cart to server cart
   */
  syncLocalCartToServer(): Observable<any> {
    const localItems = this.getLocalCartItems();

    if (localItems.length === 0) {
      return from([null]); // Return empty observable
    }

    // Create array of add to cart requests
    const addRequests = localItems.map(item =>
      this.addToCart({
        productSkuId: item.productSkuId,
        quantity: item.quantity,
      })
    );

    // Send all requests and wait for completion
    return forkJoin(addRequests).pipe(
      switchMap(() => {
        // Clear local cart after successful sync
        this.clearLocalCart();
        return from([true]);
      })
    );
  }
}
