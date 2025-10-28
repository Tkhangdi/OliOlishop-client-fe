export interface AddToCartRequest {
  productSkuId: string;
  quantity: number;
}

export interface CartItem {
  id: number | string;
  cartItemId?: number | string;
  productSpuId: string;
  productSkuId: string;
  name: string;
  thumbnail: string;
  variant: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

export interface CartResponse {
  cartItems: CartItem[];
  distinctProductCount: number;
  totalAmount: number;
  totalQuantity: number;
}
