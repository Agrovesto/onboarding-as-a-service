/** Nigerian mobile numbers are captured as exactly 11 digits (local) or 13 digits (international with +234). */
export const PHONE_NUMBER_DIGIT_LENGTH = 11;

export const phoneNumberRegex = /^\d{11}$/;

const NG_LOCAL_PHONE_REGEX = /^0\d{10}$/; // e.g. 08012345678 (11 digits starting with 0)
const NG_INTL_PHONE_REGEX = /^(?:\+?234)\d{10}$/; // e.g. +2348012345678 or 2348012345678

export const PHONE_NUMBER_INVALID_MESSAGE = 'Phone number must be exactly 11 digits';
export const PHONE_NUMBER_STRICT_INVALID_MESSAGE =
  'Enter a valid Nigerian phone number, e.g. 08012345678 or +2348012345678';
export const PHONE_NUMBER_REQUIRED_MESSAGE = 'Phone number is required';

export interface PhoneValidationOptions {
  mode?: 'required' | 'optional';
  /**
   * - `legacy` (default): Validates purely that input has 11 digits (preserves original behavior).
   * - `nigerian`: Validates local (0XXXXXXXXXX) or international (+234XXXXXXXXXX / 234XXXXXXXXXX) format.
   */
  format?: 'legacy' | 'nigerian';
}

/**
 * Digits/plus sign handling for controlled phone inputs.
 *
 * @param value - Raw phone input
 * @param maxLength - Maximum digit count (defaults to 11 for standard digits, or 13 if formatted/plus-prefixed)
 * @returns Sanitized phone value
 */
export function sanitizePhoneNumber(
  value: string,
  maxLength?: number,
): string {
  const trimmed = value.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = value.replace(/\D/g, '');

  if (hasLeadingPlus) {
    const max = maxLength ?? 13; // +234 + 10 digits
    return `+${digits.slice(0, max)}`;
  }

  const max = maxLength ?? PHONE_NUMBER_DIGIT_LENGTH;
  return digits.slice(0, max);
}

/**
 * Validates phone format.
 *
 * @param value - Phone input
 * @param format - Defaults to 'legacy' (11 numeric digits). Pass 'nigerian' for strict Nigerian prefix checks.
 */
export function validatePhoneNumber(
  value: string,
  format: 'legacy' | 'nigerian' = 'legacy',
): boolean {
  const trimmed = value.trim();

  if (format === 'nigerian') {
    return NG_LOCAL_PHONE_REGEX.test(trimmed) || NG_INTL_PHONE_REGEX.test(trimmed);
  }

  return phoneNumberRegex.test(sanitizePhoneNumber(value));
}

/**
 * Validates a phone number for form submit / blur feedback.
 *
 * @param value - Phone input
 * @param options - Configure mode (`required` | `optional`) and format (`legacy` | `nigerian`). 
 *                  Or pass standard mode string directly to preserve backwards compatibility.
 */
export function getPhoneNumberValidationMessage(
  value: string,
  options: 'required' | 'optional' | PhoneValidationOptions = 'required',
): string | null {
  const opts: PhoneValidationOptions =
    typeof options === 'string' ? { mode: options, format: 'legacy' } : { mode: 'required', format: 'legacy', ...options };

  const mode = opts.mode ?? 'required';
  const format = opts.format ?? 'legacy';

  const trimmed = value.trim();
  const digits = sanitizePhoneNumber(value);

  if (!digits) {
    return mode === 'required' ? PHONE_NUMBER_REQUIRED_MESSAGE : null;
  }

  if (format === 'nigerian') {
    if (!validatePhoneNumber(trimmed, 'nigerian')) {
      return PHONE_NUMBER_STRICT_INVALID_MESSAGE;
    }
  } else if (!phoneNumberRegex.test(digits)) {
    return PHONE_NUMBER_INVALID_MESSAGE;
  }

  return null;
}

/**
 * Normalizes to the 11-digit local format (0XXXXXXXXXX) expected by backends.
 */
export function normalizePhoneForSubmit(value: string): string {
  const trimmed = value.trim();
  if (NG_INTL_PHONE_REGEX.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, ''); // strip '+' and keep digits
    return `0${digits.slice(3)}`;
  }
  return trimmed;
}