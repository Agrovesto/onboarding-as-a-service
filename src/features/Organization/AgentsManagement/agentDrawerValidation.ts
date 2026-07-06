const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_NUMBER_DIGIT_LENGTH = 11;

/**
 * Strips non-digits and caps agent phone input at 11 characters.
 *
 * @param value - Raw phone input
 * @returns Sanitized phone digits
 */
export const sanitizeAgentPhoneNumber = (value: string): string => {
  return value.replace(/\D/g, '').slice(0, PHONE_NUMBER_DIGIT_LENGTH);
};

/**
 * Returns whether an agent phone number is exactly 11 digits.
 *
 * @param value - Sanitized phone value
 * @returns True when valid
 */
export const isValidAgentPhoneNumber = (value: string): boolean => {
  return value.length === PHONE_NUMBER_DIGIT_LENGTH;
};

/**
 * Validates optional agent email format.
 *
 * @param email - Email input
 * @returns Error message or null when valid
 */
export const getAgentEmailValidationError = (email: string): string | null => {
  const trimmed = email.trim();
  if (trimmed === '') {
    return null;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter a valid email address';
  }
  return null;
};

/**
 * Validates required agent phone number.
 *
 * @param phoneNumber - Sanitized phone input
 * @returns Error message or null when valid
 */
export const getAgentPhoneValidationError = (phoneNumber: string): string | null => {
  if (!phoneNumber.trim()) {
    return 'Phone number is required';
  }
  if (!isValidAgentPhoneNumber(phoneNumber.trim())) {
    return 'Phone number must be exactly 11 digits';
  }
  return null;
};
