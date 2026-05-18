/** Nigerian NIN and BVN are 11-digit identifiers. */
export const NIN_BVN_DIGIT_LENGTH = 11;

const ELEVEN_DIGITS_ONLY = /^\d{11}$/;

/** Strip whitespace before validation or API payloads. */
export function normalizeNinBvnInput(value: string): string {
  return value.replace(/\s/g, '');
}

/** Digits only, capped length — for controlled inputs (e.g. maxLength behaviour). */
export function sanitizeNinBvnDigits(value: string, maxLen: number = NIN_BVN_DIGIT_LENGTH): string {
  return value.replace(/\D/g, '').slice(0, maxLen);
}

/** True when normalized value is exactly 11 digits (use when the field is required). */
export function isNinBvnComplete(value: string): boolean {
  return ELEVEN_DIGITS_ONLY.test(normalizeNinBvnInput(value));
}

export function getNinValidationMessage(value: string, required: boolean): string | null {
  const n = normalizeNinBvnInput(value);
  if (!n) {
    return required ? 'NIN is required' : null;
  }
  if (!ELEVEN_DIGITS_ONLY.test(n)) {
    return 'NIN must be exactly 11 digits';
  }
  return null;
}

export function getBvnValidationMessage(value: string, required: boolean): string | null {
  const n = normalizeNinBvnInput(value);
  if (!n) {
    return required ? 'BVN is required' : null;
  }
  if (!ELEVEN_DIGITS_ONLY.test(n)) {
    return 'BVN must be exactly 11 digits';
  }
  return null;
}

/**
 * @param mode optional — empty NIN/BVN allowed; non-empty must be 11 digits.
 * @param mode required — both must be present and 11 digits.
 */
export function getNinBvnValidationMessage(
  ninValue: string,
  bvnValue: string,
  mode: 'optional' | 'required' = 'optional',
): string | null {
  const required = mode === 'required';
  return getNinValidationMessage(ninValue, required) ?? getBvnValidationMessage(bvnValue, required);
}

export interface NinRemoteValidationResponse {
  isValid: boolean;
  message: string;
}

export const createNinRemoteValidator = (
  verifyNinRequest: (params: { nin: string }) => Promise<NinRemoteValidationResponse>,
) => {
  return (ninValue: string): Promise<NinRemoteValidationResponse> => {
    const normalizedNin = normalizeNinBvnInput(ninValue);
    const localValidationError = getNinValidationMessage(normalizedNin, true);
    if (localValidationError) {
      return Promise.resolve({ isValid: false, message: localValidationError });
    }
    return verifyNinRequest({ nin: normalizedNin });
  };
};
