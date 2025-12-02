export interface ProfileInfo {
  id: string;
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
  status: string;
}
