import { CartItem } from '../../../cart/data-access/model/cart.model';
import { Address } from '../../../profile/data-access/model/address.model';

export interface CartItemRequest {
  productSkuId: string;
  quantity: number;
}

export interface CheckoutRequest {
  voucherCode?: string;
  cartItemRequests: CartItemRequest[];
  addressId?: string;
  buyFromCart?: boolean;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
}

export interface Voucher {
  id: string;
  name: string;
  voucherCode: string;
  discountPercent: number;
  maxDiscountValue: number;
  minOrderValue: number;
  startDate: string;
  endDate: string;
  amount: number;
  createDate: string;
  updateDate: string;
}

export interface CheckoutItemResponse extends CartItem {
  productSpuId: string;
  weight: number;
}

export interface CheckoutResponse {
  checkOutItemResponses: CheckoutItemResponse[];
  finalAmount: number;
  discountAmount: number;
  totalAmount: number;
  appliedVoucherCode: string | null;
  address: Address[];
  paymentMethod: PaymentMethod[];
  vouchers: Voucher[];
  totalWeight: number;
  feeShip: number;
  expectedDeliveryTime: string;
}

export interface VoucherResponse {
  id: string;
  name: string;
  voucherCode: string;
  discountPercent: number;
  maxDiscountValue: number;
  minOrderValue: number;
  startDate: string;
  endDate: string;
  amount: number;
  createDate: string;
  updateDate: string;
}

export interface VoucherListResponse {
  content: VoucherResponse[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      empty: boolean;
      unsorted: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  totalPages: number;
  totalElements: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    sorted: boolean;
    empty: boolean;
    unsorted: boolean;
  };
  numberOfElements: number;
  first: boolean;
  empty: boolean;
}

export interface CreateOrderRequest {
  voucherCode?: string;
  feeShip: number;
  receiverName: string;
  receiverPhone: string;
  shippingStreet: string;
  wardId: string;
  districtId: string;
  provinceId: string;
  shippingAddress: string;
  orderItems: Array<{
    productSkuId: string;
    quantity: number;
  }>;
  buyFromCart?: boolean;
}

export interface OrderResponse {
  id: string;
  status: string;
  receiverName: string;
  receiverPhone: string;
  shippingStreet: string;
  wardId: string;
  districtId: string;
  provinceId: string;
  shippingAddress: string;
  totalAmount: number;
  feeShip: number;
  discountAmount: number | null;
  voucherDiscountAmount: number;
  finalAmount: number;
  createDate: string | null;
  updateDate: string;
  orderItems: Array<{
    id: string;
    productSkuId: string;
    name: string;
    thumbnail: string;
    variant: string;
    quantity: number;
    unitPrice: number;
    returnQuantity: number;
    allowReturn: boolean;
    rated: boolean;
  }>;
}
