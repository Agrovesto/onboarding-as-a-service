import axios from 'axios';

/**
 * Shape of the standard API error envelope returned by the backend.
 */
interface ApiErrorEnvelope {
  succeeded?: boolean;
  message?: string;
  title?: string;
  code?: string;
  /** May be a payload object, or a role list for Agrovesto-003 multi-role errors. */
  data?: unknown;
  traceId?: string | null;
  /**
   * Either a legacy string, or ASP.NET ValidationProblemDetails field map:
   * `{ "InputTarget": ["Package Target is required"] }`.
   */
  errors?: string | Record<string, string[] | string> | null;
}

/**
 * Returns true when the envelope is the multi-role selection error (Agrovesto-003).
 *
 * @param envelope - Backend error/response body
 * @returns Whether the caller must specify `currentLoggedInUserRole`
 */
const isMultiRoleSelectionEnvelope = (envelope: ApiErrorEnvelope): boolean => {
  if (envelope.code === 'Agrovesto-003') {
    return true;
  }
  return Array.isArray(envelope.data) && envelope.data.every((item) => typeof item === 'string');
};

/**
 * Flattens ASP.NET ValidationProblemDetails `errors` into a single user-facing string.
 *
 * @param errors - Field → message(s) map from a 400 validation response
 * @returns Joined validation messages, or null when nothing usable is present
 */
const formatValidationProblemErrors = (
  errors: Record<string, string[] | string> | null | undefined,
): string | null => {
  if (errors == null || typeof errors !== 'object' || Array.isArray(errors)) {
    return null;
  }

  const messages: string[] = [];
  for (const value of Object.values(errors)) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed !== '') {
        messages.push(trimmed);
      }
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string' && item.trim() !== '') {
          messages.push(item.trim());
        }
      }
    }
  }

  if (messages.length === 0) {
    return null;
  }
  return messages.join(' ');
};

/**
 * Extracts a human-readable error message from a caught error.
 *
 * Prefers the backend's `message` field from the error response body (which is
 * only available for non-2xx responses that cause axios to throw), then ASP.NET
 * ValidationProblemDetails `errors` / `title`, then the axios error message,
 * then a caller-provided default.
 * Handles Agrovesto-003 multi-role envelopes (`data` is a role name array).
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
      if (data != null && isMultiRoleSelectionEnvelope(data) && Array.isArray(data.data)) {
        const roles = (data.data as string[]).filter((role) => role.trim() !== '');
        if (roles.length > 0) {
          return `${backendMessage} (${roles.join(', ')})`;
        }
      }
      return backendMessage;
    }

    if (data?.errors != null && typeof data.errors === 'object' && !Array.isArray(data.errors)) {
      const validationMessage = formatValidationProblemErrors(data.errors);
      if (validationMessage != null) {
        return validationMessage;
      }
    }

    if (typeof data?.errors === 'string' && data.errors.trim() !== '') {
      return data.errors.trim();
    }

    const title = data?.title?.trim();
    if (title) {
      return title;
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

/**
 * Resolves a user-facing message from a successful HTTP envelope that still
 * reports `succeeded: false` (e.g. Agrovesto-003 multi-role responses).
 *
 * @param response - Backend action/detail envelope
 * @param fallbackMessage - Message when `response.message` is empty
 * @returns Non-empty error string for UI display
 */
export const getSucceededFalseApiMessage = (
  response: {
    message?: string | null;
    code?: string | null;
    data?: unknown;
  },
  fallbackMessage: string,
): string => {
  const backendMessage = response.message?.trim();
  if (backendMessage) {
    if (
      (response.code === 'Agrovesto-003' || Array.isArray(response.data)) &&
      Array.isArray(response.data)
    ) {
      const roles = response.data.filter(
        (item): item is string => typeof item === 'string' && item.trim() !== '',
      );
      if (roles.length > 0) {
        return `${backendMessage} (${roles.join(', ')})`;
      }
    }
    return backendMessage;
  }
  return fallbackMessage;
};
