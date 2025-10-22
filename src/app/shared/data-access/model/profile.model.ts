export interface ProfileInfo {
  username: string;
  email: string;
  phoneNumber: string;
  customerResponse: {
    customerId: string;
    name: string | null;
    dob: string | null;
    gender: string | null;
    loyaltyPoints: number | null;
    image: string | null;
  };
}
