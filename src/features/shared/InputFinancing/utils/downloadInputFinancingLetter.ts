import axios from 'axios';

import {
  downloadCommitmentLetterForInputFinancing,
  downloadCommitmentPaymentReceiptForInputFinancing,
  downloadCommissionLetterForInputFinancing,
  type InputFinancingScopedParams,
} from '@/services/organization/input-financing/inputfinancing.service';
import { downloadFileFromResponse } from '@/utils/downloadFileFromResponse';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export type InputFinancingLetterType = 'commitment' | 'commission' | 'payment-receipt';

/**
 * Extracts the backend error message from a failed blob-typed request.
 *
 * Blob responses store the JSON error envelope as a Blob, so it must be read
 * as text and parsed to recover the `message` field.
 *
 * @param error - The caught error from a blob request.
 * @param fallbackMessage - Message used when no backend message is available.
 * @returns The resolved, user-facing error message.
 */
const resolveBlobErrorMessage = async (
  error: unknown,
  fallbackMessage: string,
): Promise<string> => {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const parsed = JSON.parse(text) as { message?: string };
      const backendMessage = parsed.message?.trim();
      if (backendMessage) {
        return backendMessage;
      }
    } catch {
      // Ignore parse failures and fall back below.
    }
  }
  return getApiErrorMessage(error, fallbackMessage);
};

/**
 * Resolves the fallback download filename for a letter or payment receipt.
 *
 * @param letterType - Document kind being downloaded.
 * @param subscriptionId - Subscription identifier.
 * @returns Fallback filename including extension.
 */
const getFallbackFilename = (
  letterType: InputFinancingLetterType,
  subscriptionId: number,
): string => {
  if (letterType === 'commitment') {
    return `commitment-letter-${subscriptionId}.pdf`;
  }
  if (letterType === 'payment-receipt') {
    return `payment-invoice-${subscriptionId}.pdf`;
  }
  return `commission-letter-${subscriptionId}.pdf`;
};

/**
 * Downloads a commitment letter, commission letter, or payment receipt for a subscription.
 *
 * @param params - Download parameters.
 * @param params.businessCode - Organization business code.
 * @param params.organizationCode - Active organization code for scoped APIs.
 * @param params.currentLoggedInUserRole - Effective logged-in role for scoped APIs.
 * @param params.subscriptionId - Subscription identifier.
 * @param params.letterType - Letter type to download.
 * @returns Resolves when the download is triggered.
 * @throws When the API request fails.
 */
export const downloadInputFinancingLetter = async (
  params: InputFinancingScopedParams & {
    subscriptionId: number;
    letterType: InputFinancingLetterType;
  },
): Promise<void> => {
  const { subscriptionId, letterType, ...scopedParams } = params;
  const fallbackFilename = getFallbackFilename(letterType, subscriptionId);
  const fallbackErrorMessage =
    letterType === 'payment-receipt'
      ? 'Failed to download payment invoice.'
      : 'Failed to download letter.';

  try {
    let response;
    if (letterType === 'commitment') {
      response = await downloadCommitmentLetterForInputFinancing(scopedParams, subscriptionId);
    } else if (letterType === 'payment-receipt') {
      response = await downloadCommitmentPaymentReceiptForInputFinancing(
        scopedParams,
        subscriptionId,
      );
    } else {
      response = await downloadCommissionLetterForInputFinancing(scopedParams, subscriptionId);
    }

    downloadFileFromResponse(response, fallbackFilename);
  } catch (error) {
    throw new Error(await resolveBlobErrorMessage(error, fallbackErrorMessage));
  }
};
