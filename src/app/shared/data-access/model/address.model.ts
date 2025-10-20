import { Address } from '../api/address.service';

export interface AddressData extends Address {
  wardId?: string;
}
