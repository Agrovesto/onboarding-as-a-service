const NG_LOCAL_PHONE_REGEX = /^0\d{10}$/;        // e.g. 08012345678 (11 digits, starts with 0)
const NG_INTL_PHONE_REGEX = /^(?:\+?234)\d{10}$/; // e.g. +2348012345678 or 2348012345678

export function sanitizePhoneInput(value: string): string {
    // keep digits and a single leading '+'
    const hasLeadingPlus = value.trim().startsWith('+');
    const digits = value.replace(/\D/g, '');
    return hasLeadingPlus ? `+${digits}` : digits;
}

export function isValidNigerianPhone(value: string): boolean {
    const trimmed = value.trim();
    return NG_LOCAL_PHONE_REGEX.test(trimmed) || NG_INTL_PHONE_REGEX.test(trimmed);
}

export function getPhoneValidationMessage(value: string): string | null {
    const trimmed = value.trim();
    if (trimmed.length === 0) return 'Phone number is required.';
    if (!isValidNigerianPhone(trimmed)) {
        return 'Enter a valid Nigerian phone number, e.g. 08012345678.';
    }
    return null;
}

/** Normalizes to the 11-digit local format (0XXXXXXXXXX) the backend expects. */
export function normalizePhoneForSubmit(value: string): string {
    const trimmed = value.trim();
    if (NG_INTL_PHONE_REGEX.test(trimmed)) {
        const digits = trimmed.replace(/\D/g, ''); // strip '+', keep '234...'
        return `0${digits.slice(3)}`;
    }
    return trimmed;
}