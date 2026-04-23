export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const phoneNumberRegex = /^\d{11}$/;
export const pinRegex = /^\d{6}$/;
export const PHONE_NUMBER_DIGIT_LENGTH = 11;

// validate password
export const validatePassword = (password: string) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (password.length < minLength) {
    return "Password must be at least 8 characters long.";
  }
  if (!hasUpperCase) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!hasLowerCase) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!hasNumber) {
    return "Password must contain at least one number.";
  }
  if (!hasSpecialChar) {
    return "Password must contain at least one special character.";
  }
  return null;
};

// validate phone number
export const validatePhoneNumber = (phoneNumber: string) => {
  return phoneNumberRegex.test(phoneNumber);
};

export const sanitizePhoneNumber = (
  phoneNumber: string,
  maxLength: number = PHONE_NUMBER_DIGIT_LENGTH
): string => {
  return phoneNumber.replace(/\D/g, '').slice(0, maxLength);
};
export const validateEmail = (email: string) => {
  return emailRegex.test(email);
};
// validate pin
export const validatePin = (pin: string) => {
  return pinRegex.test(pin);
};

