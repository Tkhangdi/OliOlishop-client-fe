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
