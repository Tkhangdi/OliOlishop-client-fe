export interface SendOtpRequest {
  email: string;
  type: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  type: string;
}

export interface ResetPasswordRequest {
  email: string;
  newPassword: string;
  reNewPassword: string;
  type: string;
}
