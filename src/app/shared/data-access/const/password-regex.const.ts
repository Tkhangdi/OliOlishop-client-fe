// Password must be at least 8 characters and contain at least:
// - 1 uppercase letter
// - 1 lowercase letter
// - 1 digit
// - 1 special character
export const passwordRegex =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])[A-Za-z\d!@#$%^&*(),.?":{}|<>]{8,}$/;
