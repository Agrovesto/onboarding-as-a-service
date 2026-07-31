 
import type {
  OrganizationFarmerBulkUploadData,
  OrganizationFarmerBulkUploadRowError,
  OrganizationMembershipBulkUploadData,
  OrganizationMembershipBulkUploadRowError,
} from '@/services/organization/type';

/** Shared UI model for organization bulk upload outcomes (farmers or memberships). */
export type OrganizationBulkUploadUiResult = {
  totalRows: number;
  successCount: number;
  failureCount: number;
  alreadyExistedCount: number;
  errorMessages: string[];
};

export type OrganizationBulkUploadOutcome =
  | 'success'
  | 'partial'
  | 'failed'
  | 'already_existed';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value != null && typeof value === 'object';

/**
 * Type guard for the organization membership bulk upload result payload.
 *
 * @param value - Unknown API value
 * @returns True when the value matches the bulk upload summary shape
 */
export const isOrganizationMembershipBulkUploadData = (
  value: unknown,
): value is OrganizationMembershipBulkUploadData => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.totalRows === 'number' &&
    typeof value.successCount === 'number' &&
    typeof value.failureCount === 'number' &&
    Array.isArray(value.errors)
  );
};

/**
 * Type guard for a farmer bulk-upload row error (`rowIndex` + `reason`).
 *
 * @param value - Unknown row value
 * @returns True when the row matches the farmer error shape
 */
export const isOrganizationFarmerBulkUploadRowError = (
  value: unknown,
): value is OrganizationFarmerBulkUploadRowError => {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.rowIndex === 'number' &&
    typeof value.reason === 'string' &&
    (typeof value.phoneNumber === 'string' || value.phoneNumber == null)
  );
};

/**
 * Type guard for organization farmer bulk upload summary data.
 *
 * @param value - Unknown API value
 * @returns True when the value matches the farmer bulk upload summary shape
 */
export const isOrganizationFarmerBulkUploadData = (
  value: unknown,
): value is OrganizationFarmerBulkUploadData => {
  if (!isRecord(value)) {
    return false;
  }

  if (!Array.isArray(value.errors)) {
    return false;
  }

  const hasCounts =
    typeof value.totalRows === 'number' &&
    typeof value.successCount === 'number' &&
    typeof value.failureCount === 'number';

  if (hasCounts) {
    return true;
  }

  // Some responses return only the errors array with counts omitted.
  return value.errors.every(isOrganizationFarmerBulkUploadRowError);
};

/**
 * Extracts bulk upload summary data from a standard API envelope or raw payload.
 *
 * @param response - API response or raw body
 * @returns Parsed bulk upload summary, or null when not present
 */
export const resolveOrganizationMembershipBulkUploadData = (
  response: unknown,
): OrganizationMembershipBulkUploadData | null => {
  if (!isRecord(response)) {
    return null;
  }

  if (isOrganizationMembershipBulkUploadData(response.data)) {
    return response.data;
  }

  if (isOrganizationMembershipBulkUploadData(response)) {
    return response;
  }

  return null;
};

/**
 * Normalizes a farmer bulk upload payload into a typed summary.
 * Derives counts when the API returns only an errors array.
 *
 * @param value - Candidate summary object
 * @returns Normalized farmer bulk upload data, or null
 */
const normalizeOrganizationFarmerBulkUploadData = (
  value: unknown,
): OrganizationFarmerBulkUploadData | null => {
  if (!isRecord(value) || !Array.isArray(value.errors)) {
    return null;
  }

  const errors = value.errors.filter(isOrganizationFarmerBulkUploadRowError);
  if (errors.length === 0 && value.errors.length > 0) {
    return null;
  }

  const failureCount =
    typeof value.failureCount === 'number'
      ? value.failureCount
      : typeof value.failed === 'number'
        ? value.failed
        : errors.length;
  const successCount =
    typeof value.successCount === 'number'
      ? value.successCount
      : typeof value.succeeded === 'number'
        ? value.succeeded
        : typeof value.successful === 'number'
          ? value.successful
          : 0;
  const alreadyExistedCount =
    typeof value.alreadyExistedCount === 'number'
      ? value.alreadyExistedCount
      : typeof value.alreadyExisted === 'number'
        ? value.alreadyExisted
        : 0;
  const totalRows =
    typeof value.totalRows === 'number'
      ? value.totalRows
      : typeof value.total === 'number'
        ? value.total
        : successCount + failureCount + alreadyExistedCount;

  return {
    totalRows,
    successCount,
    failureCount,
    alreadyExistedCount,
    errors,
  };
};

/**
 * Extracts farmer bulk upload summary from an API envelope, raw summary, or errors-only body.
 * When counts are omitted but the envelope reports success with row errors, treats the upload
 * as partial so the modal stays open and lists failures.
 *
 * @param response - API response or raw body
 * @returns Parsed farmer bulk upload summary, or null when not present
 */
export const resolveOrganizationFarmerBulkUploadData = (
  response: unknown,
): OrganizationFarmerBulkUploadData | null => {
  if (!isRecord(response)) {
    return null;
  }

  const envelopeSucceeded =
    typeof response.succeeded === 'boolean' ? response.succeeded : undefined;
  const envelopeMessage =
    typeof response.message === 'string' ? response.message : '';

  const applyEnvelopeHints = (
    result: OrganizationFarmerBulkUploadData,
  ): OrganizationFarmerBulkUploadData => {
    if (result.successCount > 0 || result.errors.length === 0) {
      return result;
    }

    const successFromMessage = envelopeMessage.match(
      /(\d+)\s+(?:farmers?\s+)?(?:uploaded|succeeded|successful)/i,
    );
    if (successFromMessage != null) {
      const parsedSuccess = Number(successFromMessage[1]);
      if (!Number.isNaN(parsedSuccess) && parsedSuccess > 0) {
        return {
          ...result,
          successCount: parsedSuccess,
          totalRows: Math.max(result.totalRows, parsedSuccess + result.failureCount),
        };
      }
    }

    // Envelope succeeded with only row errors → partial (unknown success count shown as 0 would look like total failure).
    if (envelopeSucceeded === true && result.failureCount > 0) {
      const inferredSuccess = Math.max(result.totalRows - result.failureCount, 0);
      return {
        ...result,
        successCount: inferredSuccess > 0 ? inferredSuccess : result.successCount,
        // Keep modal open with errors; toast uses partial when successCount > 0,
        // otherwise still show the error list via failure path.
      };
    }

    return result;
  };

  const fromData = normalizeOrganizationFarmerBulkUploadData(response.data);
  if (fromData != null) {
    return applyEnvelopeHints(fromData);
  }

  const fromRoot = normalizeOrganizationFarmerBulkUploadData(response);
  if (fromRoot != null) {
    return applyEnvelopeHints(fromRoot);
  }

  // Body is a bare errors array (as in partial-failure samples).
  if (Array.isArray(response) && response.every(isOrganizationFarmerBulkUploadRowError)) {
    return {
      totalRows: response.length,
      successCount: 0,
      failureCount: response.length,
      errors: response,
    };
  }

  if (Array.isArray(response.data) && response.data.every(isOrganizationFarmerBulkUploadRowError)) {
    const errors = response.data;
    return applyEnvelopeHints({
      totalRows: errors.length,
      successCount: 0,
      failureCount: errors.length,
      errors,
    });
  }

  return null;
};

/**
 * Flattens membership row-level bulk upload errors into unique user-facing messages.
 *
 * @param errors - Row error records from the bulk upload API
 * @returns Deduplicated error messages in upload order
 */
export const flattenMembershipBulkUploadErrorMessages = (
  errors: OrganizationMembershipBulkUploadRowError[],
): string[] => {
  const seen = new Set<string>();
  const messages: string[] = [];

  for (const error of errors) {
    for (const message of error.messages) {
      const trimmed = message.trim();
      if (trimmed !== '' && !seen.has(trimmed)) {
        seen.add(trimmed);
        messages.push(trimmed);
      }
    }
  }

  return messages;
};

/**
 * Formats farmer bulk-upload row errors for display in the modal.
 * Keeps API reasons that already include a row prefix as-is.
 *
 * @param errors - Farmer row error records from the bulk upload API
 * @returns Deduplicated messages including row index and reason
 */
export const flattenFarmerBulkUploadErrorMessages = (
  errors: OrganizationFarmerBulkUploadRowError[],
): string[] => {
  const seen = new Set<string>();
  const messages: string[] = [];

  for (const error of errors) {
    const reason = error.reason.trim();
    if (reason === '') {
      continue;
    }
    const alreadyHasRowPrefix = /^row\s+\d+/i.test(reason);
    const formatted = alreadyHasRowPrefix
      ? reason
      : `Row ${error.rowIndex}: ${reason}`;
    if (!seen.has(formatted)) {
      seen.add(formatted);
      messages.push(formatted);
    }
  }

  return messages;
};

/**
 * Interprets a bulk upload summary for UI handling.
 *
 * @param result - Counts from a farmer or membership bulk upload
 * @returns Outcome indicating full success, already-existed only, partial, or failure
 */
export const getOrganizationBulkUploadOutcome = (result: {
  successCount: number;
  failureCount: number;
  alreadyExistedCount?: number;
}): OrganizationBulkUploadOutcome => {
  const alreadyExistedCount = result.alreadyExistedCount ?? 0;

  if (result.failureCount > 0 && result.successCount === 0 && alreadyExistedCount === 0) {
    return 'failed';
  }
  if (result.failureCount > 0) {
    return 'partial';
  }
  if (result.successCount > 0) {
    return 'success';
  }
  if (alreadyExistedCount > 0) {
    return 'already_existed';
  }
  return 'failed';
};

/**
 * @deprecated Prefer {@link getOrganizationBulkUploadOutcome}
 */
export const getOrganizationMembershipBulkUploadOutcome = (
  result: OrganizationMembershipBulkUploadData,
): OrganizationBulkUploadOutcome => getOrganizationBulkUploadOutcome(result);

/**
 * Builds the shared UI result for membership bulk upload.
 *
 * @param result - Membership bulk upload summary
 * @returns UI-ready counts and messages
 */
export const toMembershipBulkUploadUiResult = (
  result: OrganizationMembershipBulkUploadData,
): OrganizationBulkUploadUiResult => ({
  totalRows: result.totalRows,
  successCount: result.successCount,
  failureCount: result.failureCount,
  alreadyExistedCount: 0,
  errorMessages: flattenMembershipBulkUploadErrorMessages(result.errors),
});

/**
 * Builds the shared UI result for farmer bulk upload.
 *
 * @param result - Farmer bulk upload summary
 * @returns UI-ready counts and messages
 */
export const toFarmerBulkUploadUiResult = (
  result: OrganizationFarmerBulkUploadData,
): OrganizationBulkUploadUiResult => ({
  totalRows: result.totalRows,
  successCount: result.successCount,
  failureCount: result.failureCount,
  alreadyExistedCount: result.alreadyExistedCount ?? 0,
  errorMessages: flattenFarmerBulkUploadErrorMessages(result.errors),
});
