export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResult {
  authenticated: boolean;
  accessToken: string;
  refreshToken: string;
}
