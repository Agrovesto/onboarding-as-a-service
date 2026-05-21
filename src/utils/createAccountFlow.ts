/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable no-nested-ternary */
import type { CreateAccountResponse } from '@/services/auth/types';

export interface CreateAccountFlowOutcome {
  /** True when the account already exists; caller should redirect to /login. */
  isExisting: boolean;
  /** Server message (or sensible fallback) for the toast on either branch. */
  message: string;
  /** Server-issued user id (when present); used by the next onboarding step. */
  userId: string;
}

/**
 * Normalizes the create-account response so onboarding flows can branch
 * cleanly between "continue profile" and "redirect to login".
 *
 * @param response - Raw API envelope from authApis.CreateAccount.
 * @returns Outcome flags consumed by onboarding screens.
 */
export function interpretCreateAccountResponse(
  response: CreateAccountResponse,
): CreateAccountFlowOutcome {
  const data = response.data || ({} as CreateAccountResponse['data']);
  const isExisting = Boolean(data.isExisting );
  const messageTrimmed = response.message.trim() || '';
  return {
    isExisting,
    message:
      messageTrimmed !== ''
        ? messageTrimmed
        : isExisting
          ? 'Account already exists. Please log in.'
          : 'Account created successfully.',
    userId: data.id || '',
  };
}
