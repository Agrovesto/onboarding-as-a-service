import axios from 'axios';

/**
 * Shape of the standard API error envelope returned by the backend.
 */
interface ApiErrorEnvelope {
  succeeded?: boolean;
  message?: string;
  traceId?: string;
}

/**
 * Extracts a human-readable error message from a caught error.
 *
 * Prefers the backend's `message` field from the error response body (which is
 * only available for non-2xx responses that cause axios to throw), then falls
 * back to the axios error message, then to a caller-provided default.
 *
 * @param error - The unknown error caught in a try/catch block.
 * @param fallbackMessage - Message to use when no backend message is available.
 * @returns A non-empty, user-facing error message.
 */
export const getApiErrorMessage = (error: unknown, fallbackMessage: string): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorEnvelope | undefined;
    const backendMessage = data?.message?.trim();
    if (backendMessage) {
      return backendMessage;
    }
    if (error.message.trim()) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
};
