/** Nigerian mobile numbers are captured as exactly 11 digits. */
export const PHONE_NUMBER_DIGIT_LENGTH = 11;

export const phoneNumberRegex = /^\d{11}$/;

export const PHONE_NUMBER_INVALID_MESSAGE =
  'Phone number must be exactly 11 digits';

export const PHONE_NUMBER_REQUIRED_MESSAGE = 'Phone number is required';

/**
 * Digits only, capped length — for controlled phone inputs.
 *
 * @param value - Raw phone input
 * @param maxLength - Maximum digit count (defaults to {@link PHONE_NUMBER_DIGIT_LENGTH})
 * @returns Sanitized phone digits
 */
export function sanitizePhoneNumber(
  value: string,
  maxLength: number = PHONE_NUMBER_DIGIT_LENGTH,
): string {
  return value.replace(/\D/g, '').slice(0, maxLength);
}

/**
 * Returns whether the value is exactly 11 digits after sanitization.
 *
 * @param value - Phone input (may include non-digits)
 * @returns True when the sanitized value matches {@link phoneNumberRegex}
 */
export function validatePhoneNumber(value: string): boolean {
  return phoneNumberRegex.test(sanitizePhoneNumber(value));
}

/**
 * Validates a phone number for form submit / blur feedback.
 *
 * @param value - Phone input
 * @param mode - `required` rejects empty; `optional` allows empty but requires 11 digits when filled
 * @returns Error message, or null when valid
 */
export function getPhoneNumberValidationMessage(
  value: string,
  mode: 'required' | 'optional' = 'required',
): string | null {
  const normalized = sanitizePhoneNumber(value);
  if (!normalized) {
    return mode === 'required' ? PHONE_NUMBER_REQUIRED_MESSAGE : null;
  }
  if (!phoneNumberRegex.test(normalized)) {
    return PHONE_NUMBER_INVALID_MESSAGE;
  }
  return null;
}
