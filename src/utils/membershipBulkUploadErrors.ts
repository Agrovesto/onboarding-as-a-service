import type {
  OrganizationMembershipBulkUploadData,
  OrganizationMembershipBulkUploadRowError,
} from '@/services/organization/type';

/**
 * Type guard for the organization membership bulk upload result payload.
 *
 * @param value - Unknown API value
 * @returns True when the value matches the bulk upload summary shape
 */
export const isOrganizationMembershipBulkUploadData = (
  value: unknown,
): value is OrganizationMembershipBulkUploadData => {
  if (value == null || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.totalRows === 'number' &&
    typeof record.successCount === 'number' &&
    typeof record.failureCount === 'number' &&
    Array.isArray(record.errors)
  );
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
  if (response == null || typeof response !== 'object') {
    return null;
  }

  const record = response as Record<string, unknown>;

  if (isOrganizationMembershipBulkUploadData(record.data)) {
    return record.data;
  }

  if (isOrganizationMembershipBulkUploadData(record)) {
    return record;
  }

  return null;
};

/**
 * Flattens row-level bulk upload errors into unique user-facing messages.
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

export type OrganizationMembershipBulkUploadOutcome = 'success' | 'partial' | 'failed';

/**
 * Interprets a membership bulk upload summary for UI handling.
 *
 * @param result - Bulk upload summary from the API
 * @returns Outcome indicating full success, partial success, or total failure
 */
export const getOrganizationMembershipBulkUploadOutcome = (
  result: OrganizationMembershipBulkUploadData,
): OrganizationMembershipBulkUploadOutcome => {
  if (result.failureCount > 0 && result.successCount === 0) {
    return 'failed';
  }
  if (result.failureCount > 0 && result.successCount > 0) {
    return 'partial';
  }
  if (result.successCount > 0) {
    return 'success';
  }
  return 'failed';
};
