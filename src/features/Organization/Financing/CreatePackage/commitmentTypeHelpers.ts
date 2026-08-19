import { parsePackageNumericValue } from './createPackageTypes';
import { COMMITMENT_TYPE_OPTIONS } from './data/packageSelectOptions';

import { CommitmentType } from '@/utils/functions/Enums';


/**
 * API commitment type codes:
 * 1 = StaticFee (fixed amount)
 * 2 = PercentageOfTotalValue (e.g. 0.1 = 10%)
 * 3 = Custom
 */
const VALID_COMMITMENT_TYPES = new Set<number>([
  CommitmentType.STATIC_FEE,
  CommitmentType.PERCENTAGE_OF_TOTAL_VALUE,
  CommitmentType.CUSTOM,
]);

/**
 * Returns true when the value is a supported CommitmentType enum code (1, 2, or 3).
 *
 * @param value - Candidate commitment type
 */
export function isValidCommitmentType(value: number): value is CommitmentType {
  return VALID_COMMITMENT_TYPES.has(value);
}

/**
 * Resolves the commitment type code sent to create/update package APIs.
 *
 * @param commitmentRequired - Whether the package requires a commitment
 * @param commitmentType - Selected CommitmentType enum value from the form
 * @returns 0 when commitment is not required; otherwise 1, 2, or 3
 */
export function resolveCommitmentTypeForApi(
  commitmentRequired: boolean,
  commitmentType: number,
): CommitmentType | 0 {
  if (!commitmentRequired) {
    return 0;
  }
  return isValidCommitmentType(commitmentType) ? commitmentType : 0;
}

/**
 * Converts a UI commitment value to the API format for the selected commitment type.
 *
 * @param commitmentType - CommitmentType enum value (1, 2, or 3)
 * @param rawValue - User-entered commitment value
 * @returns API-ready commitment value
 */
export function mapCommitmentValueToApi(commitmentType: CommitmentType, rawValue: string): number {
  const parsed = parsePackageNumericValue(rawValue);
  if (commitmentType === CommitmentType.PERCENTAGE_OF_TOTAL_VALUE) {
    return parsed / 100;
  }
  return parsed;
}

/**
 * Converts an API commitment value into the form display string for the selected type.
 *
 * @param commitmentType - CommitmentType enum value (1, 2, or 3)
 * @param apiValue - Commitment value returned by the package detail API
 * @returns String suitable for form inputs (percent as 0–100 for type 2)
 */
export function mapCommitmentValueFromApi(commitmentType: CommitmentType, apiValue: number): string {
  if (commitmentType === CommitmentType.PERCENTAGE_OF_TOTAL_VALUE) {
    if (apiValue > 0 && apiValue <= 1) {
      return String(Math.round(apiValue * 100));
    }
  }
  return String(apiValue);
}

/**
 * Resolves commitment type from package detail (numeric code or display label).
 *
 * @param commitmentType - Numeric commitment type from API, when available
 * @param commitmentTypeLabel - Human-readable commitment type label from API, when available
 * @returns CommitmentType enum value, or 0 when unknown
 */
export function resolveCommitmentTypeFromDetail(
  commitmentType: number | undefined,
  commitmentTypeLabel: string | undefined,
): CommitmentType | 0 {
  if (commitmentType != null && isValidCommitmentType(commitmentType)) {
    return commitmentType;
  }

  const normalizedLabel = commitmentTypeLabel?.trim().toLowerCase();
  if (!normalizedLabel) {
    return 0;
  }

  const match = COMMITMENT_TYPE_OPTIONS.find(
    (option) =>
      typeof option.value === 'number' &&
      option.label.trim().toLowerCase() === normalizedLabel,
  );
  if (match != null && typeof match.value === 'number' && isValidCommitmentType(match.value)) {
    return match.value;
  }

  return 0;
}
