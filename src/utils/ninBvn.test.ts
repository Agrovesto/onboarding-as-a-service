import { describe, expect, it, vi } from 'vitest';

import {
  createNinRemoteValidator, getNinBvnValidationMessage, isNinBvnComplete,
  normalizeNinBvnInput, sanitizeNinBvnDigits,
} from './ninBvn';

describe('NIN/BVN helpers', () => {
  it('normalizes and sanitizes identifiers', () => {
    expect(normalizeNinBvnInput('12 345 678 901')).toBe('12345678901');
    expect(sanitizeNinBvnDigits('12a345-6789012')).toBe('12345678901');
    expect(isNinBvnComplete('12345 678901')).toBe(true);
    expect(isNinBvnComplete('123')).toBe(false);
  });

  it('validates optional and required pairs', () => {
    expect(getNinBvnValidationMessage('', '')).toBeNull();
    expect(getNinBvnValidationMessage('', '', 'required')).toBe('NIN is required');
    expect(getNinBvnValidationMessage('123', '12345678901')).toBe('NIN must be exactly 11 digits');
    expect(getNinBvnValidationMessage('12345678901', '12345678901', 'required')).toBeNull();
  });

  it('does not call remote validation for invalid input', async () => {
    const request = vi.fn();
    const validate = createNinRemoteValidator(request);
    await expect(validate('bad')).resolves.toEqual({ isValid: false, message: 'NIN must be exactly 11 digits' });
    expect(request).not.toHaveBeenCalled();
    request.mockResolvedValue({ isValid: true, message: 'ok' });
    await expect(validate('12345 678901')).resolves.toEqual({ isValid: true, message: 'ok' });
    expect(request).toHaveBeenCalledWith({ nin: '12345678901' });
  });
});
