import axios from 'axios';

import {
  downloadCommitmentLetterForInputFinancing,
  downloadCommissionLetterForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import { downloadFileFromResponse } from '@/utils/downloadFileFromResponse';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

export type InputFinancingLetterType = 'commitment' | 'commission';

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
 * Downloads a commitment or commission letter for a subscription.
 *
 * @param params - Download parameters.
 * @param params.businessCode - Organization business code.
 * @param params.subscriptionId - Subscription identifier.
 * @param params.letterType - Letter type to download.
 * @returns Resolves when the download is triggered.
 * @throws When the API request fails.
 */
export const downloadInputFinancingLetter = async (params: {
  businessCode: string;
  subscriptionId: number;
  letterType: InputFinancingLetterType;
}): Promise<void> => {
  const { businessCode, subscriptionId, letterType } = params;
  const fallbackFilename =
    letterType === 'commitment'
      ? `commitment-letter-${subscriptionId}.pdf`
      : `commission-letter-${subscriptionId}.pdf`;

  try {
    const response =
      letterType === 'commitment'
        ? await downloadCommitmentLetterForInputFinancing({ businessCode }, subscriptionId)
        : await downloadCommissionLetterForInputFinancing({ businessCode }, subscriptionId);

    downloadFileFromResponse(response, fallbackFilename);
  } catch (error) {
    throw new Error(await resolveBlobErrorMessage(error, 'Failed to download letter.'));
  }
};
