import { describe, expect, it } from 'vitest';

import type { CreateAccountResponse } from '@/services/auth/types';

import { interpretCreateAccountResponse } from './createAccountFlow';

/**
 * Builds a minimal CreateAccountResponse for interpreter unit tests.
 *
 * @param overrides - Partial fields to merge into the default envelope.
 * @returns A CreateAccountResponse suitable for interpretCreateAccountResponse.
 */
function buildCreateAccountResponse(
  overrides: {
    message?: string;
    data?: Partial<CreateAccountResponse['data']>;
  } = {},
): CreateAccountResponse {
  return {
    code: '00',
    succeeded: true,
    message: overrides.message ?? '',
    data: {
      id: 'user-123',
      phoneNumber: null,
      pin: null,
      password: '',
      email: 'test@example.com',
      ...overrides.data,
    },
  };
}

describe('interpretCreateAccountResponse', () => {
  it('redirects to login when shouldLogin is true and uses login fallback message', () => {
    const outcome = interpretCreateAccountResponse(
      buildCreateAccountResponse({ data: { shouldLogin: true } }),
    );

    expect(outcome.shouldLogin).toBe(true);
    expect(outcome.message).toBe('Account already exists. Please log in.');
    expect(outcome.userId).toBe('user-123');
  });

  it('continues onboarding when shouldLogin is false', () => {
    const outcome = interpretCreateAccountResponse(
      buildCreateAccountResponse({ data: { shouldLogin: false } }),
    );

    expect(outcome.shouldLogin).toBe(false);
    expect(outcome.message).toBe('Account created successfully.');
    expect(outcome.userId).toBe('user-123');
  });

  it('continues onboarding when shouldLogin is missing', () => {
    const outcome = interpretCreateAccountResponse(buildCreateAccountResponse());

    expect(outcome.shouldLogin).toBe(false);
    expect(outcome.message).toBe('Account created successfully.');
  });

  it('prefers a non-empty server message over fallbacks', () => {
    const outcome = interpretCreateAccountResponse(
      buildCreateAccountResponse({
        message: '  Welcome back  ',
        data: { shouldLogin: true },
      }),
    );

    expect(outcome.shouldLogin).toBe(true);
    expect(outcome.message).toBe('Welcome back');
  });

  it('maps userId from data.id and tolerates missing data', () => {
    const withId = interpretCreateAccountResponse(
      buildCreateAccountResponse({ data: { id: 'abc-999' } }),
    );
    expect(withId.userId).toBe('abc-999');

    const withoutData = interpretCreateAccountResponse({
      code: '00',
      succeeded: true,
      message: 'ok',
      data: undefined as unknown as CreateAccountResponse['data'],
    });
    expect(withoutData.userId).toBe('');
    expect(withoutData.shouldLogin).toBe(false);
    expect(withoutData.message).toBe('ok');
  });
});
