import { parsePackageNumericValue } from './createPackageTypes';
import { COMMITMENT_TYPE_OPTIONS } from './data/packageSelectOptions';

import { CommitmentType } from '@/utils/functions/Enums';


/**
 * API commitment type codes:
 * 1 = StaticFee (fixed amount)
 * 2 = PercentageOfTotalValue (e.g. 5 = 5%; backend applies percentage math)
 * 3 = Custom
 *
 * Commitment values are sent as entered. Do not divide percentages by 100 —
 * the backend handles manipulation from commitmentType.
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
 * @returns null when commitment is not required or type was not captured; otherwise 1, 2, or 3
 */
export function resolveCommitmentTypeForApi(
  commitmentRequired: boolean,
  commitmentType: number,
): CommitmentType | null {
  if (!commitmentRequired) {
    return null;
  }
  return isValidCommitmentType(commitmentType) ? commitmentType : null;
}

/**
 * Parses a UI commitment value for the API without type-based scaling.
 * Percentage and static amounts are sent as entered; the backend interprets
 * them from commitmentType.
 *
 * @param _commitmentType - CommitmentType enum value (unused; kept for call-site clarity)
 * @param rawValue - User-entered commitment value
 * @returns Parsed numeric commitment value as entered
 */
export function mapCommitmentValueToApi(_commitmentType: CommitmentType, rawValue: string): number {
  return parsePackageNumericValue(rawValue);
}

/**
 * Converts an API commitment value into the form display string as returned.
 * No percentage scaling — backend already stores display-ready values.
 *
 * @param _commitmentType - CommitmentType enum value (unused; kept for call-site clarity)
 * @param apiValue - Commitment value returned by the package detail API
 * @returns String suitable for form inputs
 */
export function mapCommitmentValueFromApi(_commitmentType: CommitmentType, apiValue: number): string {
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
