export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const pinRegex = /^\d{6}$/;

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

/** @deprecated Import from `@/utils/phoneNumber` — re-exported for existing call sites. */
export {
  PHONE_NUMBER_DIGIT_LENGTH,
  PHONE_NUMBER_INVALID_MESSAGE,
  PHONE_NUMBER_REQUIRED_MESSAGE,
  getPhoneNumberValidationMessage,
  phoneNumberRegex,
  sanitizePhoneNumber,
  validatePhoneNumber,
} from '@/utils/phoneNumber';

export const validateEmail = (email: string) => {
  return emailRegex.test(email);
};
// validate pin
export const validatePin = (pin: string) => {
  return pinRegex.test(pin);
};
