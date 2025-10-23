export interface Address {
  id: string;
  name: string;
  phoneNumber: string;
  detailAddress: string;
  defaultAddress: boolean;
  wardId?: string;
  province?: {
    id: string;
    name: string;
  };
  district?: {
    id: string;
    name: string;
    provinceId: string;
  };
  ward?: {
    id: string;
    name: string;
    districtId: string;
  };
}

export interface CreateAddressRequest {
  wardId: string;
  detailAddress: string;
  phoneNumber: string;
  name: string;
  isDefault: boolean | string;
  addressType?: string;
}

export interface Province {
  id: string;
  name: string;
}

export interface District {
  id: string;
  name: string;
  provinceId: string;
}

export interface Ward {
  id: string;
  name: string;
  districtId: string;
}
