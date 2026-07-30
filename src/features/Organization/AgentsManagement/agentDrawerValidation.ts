import { emailRegex } from '@/helperFunction/utils';
import {
  getPhoneNumberValidationMessage,
  sanitizePhoneNumber,
  validatePhoneNumber,
} from '@/utils/phoneNumber';

/**
 * Strips non-digits and caps agent phone input at 11 characters.
 *
 * @param value - Raw phone input
 * @returns Sanitized phone digits
 */
export const sanitizeAgentPhoneNumber = (value: string): string =>
  sanitizePhoneNumber(value);

/**
 * Returns whether an agent phone number is exactly 11 digits.
 *
 * @param value - Sanitized phone value
 * @returns True when valid
 */
export const isValidAgentPhoneNumber = (value: string): boolean =>
  validatePhoneNumber(value);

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
  if (!emailRegex.test(trimmed)) {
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
export const getAgentPhoneValidationError = (phoneNumber: string): string | null =>
  getPhoneNumberValidationMessage(phoneNumber, 'required');
