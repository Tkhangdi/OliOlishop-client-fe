export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  phoneNumber: string;
}

export interface RegisterOtpResponse {
  code: number;
  message: string;
  result?: string; // Optional vì khi lỗi không có result
  status: number;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  type: string; // "REGISTER"
}

export interface VerifyOtpResult {
  username: string;
  email: string;
  phoneNumber: string;
  customerResponse: any | null;
}

export interface VerifyOtpResponse {
  code: number;
  message: string;
  result?: VerifyOtpResult; // Optional vì khi lỗi không có result
  status: number;
}
