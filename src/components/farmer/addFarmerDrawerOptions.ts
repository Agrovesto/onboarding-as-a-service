/**
 * Shared option lists for the Add Farmer drawer (Figma farming/identity fields).
 */

export const FARMER_GENDER_OPTIONS = ['Male', 'Female'] as const;

export const FARMER_EDUCATION_LEVELS = [
  'None',
  'Primary',
  'Secondary',
  'Tertiary',
] as const;

export const FARMER_YEARS_IN_AGRIC_OPTIONS = [
  { value: 1, label: '0 - 1 year' },
  { value: 3, label: '1 - 3 years' },
  { value: 5, label: '3 - 5 years' },
  { value: 10, label: 'More than 5 years' },
] as const;

/**
 * Resolves the display label for a years-in-agric coded value.
 *
 * @param yearsInAgric - Numeric option value stored on the form
 * @returns Matching label, or the raw number / N/A when unmatched
 */
export function getYearsInAgricLabel(yearsInAgric: number): string {
  if (!yearsInAgric) return 'N/A';
  const match = FARMER_YEARS_IN_AGRIC_OPTIONS.find((o) => o.value === yearsInAgric);
  return match?.label ?? String(yearsInAgric);
}
