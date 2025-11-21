export interface OrderStatus {
  label: string;
  code: string;
}

export interface TabItem {
  label: string;
  key: string;
  statusCodes?: string[];
}

export interface OrderItem {
  id: string;
  productSkuId: string;
  productSpuId: string;
  name: string;
  thumbnail: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  returnQuantity: number;
  allowReturn: boolean;
  rated: boolean;
}

export interface Order {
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
  voucherDiscountAmount: number | null;
  finalAmount: number;
  createDate: string;
  updateDate: string;
  orderItems: OrderItem[];
  refundSuccess: boolean;
}

export interface OrderListResult {
  content: Order[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
