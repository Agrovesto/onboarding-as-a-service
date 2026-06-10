import {
  CommitmentType,
  InputPackageRepaymentMode,
  InputSubScriptionType,
  RepaymentFrequency,
  RiskCategory,
} from '@/utils/functions/Enums';

export type SelectOption = {
  value: number | string;
  label: string;
};

export const TARGET_CROP_OPTIONS: SelectOption[] = [
  { value: 'Maize', label: 'Maize' },
  { value: 'Rice', label: 'Rice' },
  { value: 'Cassava', label: 'Cassava' },
  { value: 'Soybean', label: 'Soybean' },
  { value: 'Wheat', label: 'Wheat' },
  { value: 'Tomato', label: 'Tomato' },
  { value: 'Cocoa', label: 'Cocoa' },
];

export const PRODUCTION_SEASON_OPTIONS: SelectOption[] = [
  { value: 'Rainy Season', label: 'Rainy Season' },
  { value: 'Dry Season', label: 'Dry Season' },
  { value: 'Harmattan', label: 'Harmattan' },
  { value: 'All Year', label: 'All Year' },
];

/**
 * Builds labeled select options from a numeric string enum.
 *
 * @param enumObj - Enum object with numeric values
 * @param labels - Map of enum value to display label
 * @returns Select options for dropdowns
 */
function buildEnumOptions(
  enumObj: Record<string, number | string>,
  labels: Record<number, string>,
): SelectOption[] {
  return Object.entries(enumObj)
    .filter(([, value]) => typeof value === 'number')
    .map(([, value]) => ({
      value: value as number,
      label: labels[value as number] ?? String(value),
    }));
}

export const SUBSCRIPTION_TYPE_OPTIONS = buildEnumOptions(InputSubScriptionType, {
  [InputSubScriptionType.INDIVIDUAL]: 'Individual',
  [InputSubScriptionType.MEMBERSHIP]: 'Membership',
  [InputSubScriptionType.BOTH]: 'Both',
});

export const COMMITMENT_TYPE_OPTIONS = buildEnumOptions(CommitmentType, {
  [CommitmentType.STATIC_FEE]: 'Static Fee',
  [CommitmentType.PERCENTAGE_OF_TOTAL_VALUE]: 'Percentage of Total Value',
  [CommitmentType.CUSTOM]: 'Custom',
});

export const REPAYMENT_MODEL_OPTIONS = buildEnumOptions(InputPackageRepaymentMode, {
  [InputPackageRepaymentMode.CASH]: 'Cash',
  [InputPackageRepaymentMode.PRODUCE]: 'Produce',
  [InputPackageRepaymentMode.HYBRID]: 'Hybrid',
  [InputPackageRepaymentMode.REVENUE_SHARE]: 'Revenue Share',
});

export const REPAYMENT_FREQUENCY_OPTIONS = buildEnumOptions(RepaymentFrequency, {
  [RepaymentFrequency.WEEKLY]: 'Weekly',
  [RepaymentFrequency.BI_WEEKLY]: 'Bi-Weekly',
  [RepaymentFrequency.MONTHLY]: 'Monthly',
  [RepaymentFrequency.QUARTERLY]: 'Quarterly',
  [RepaymentFrequency.ANNUALLY]: 'Annually',
});

export const RISK_CATEGORY_OPTIONS = buildEnumOptions(RiskCategory, {
  [RiskCategory.LOW]: 'Low',
  [RiskCategory.MEDIUM]: 'Medium',
  [RiskCategory.HIGH]: 'High',
});

/**
 * Resolves a label from enum options by value.
 *
 * @param options - Select options list
 * @param value - Selected value
 * @returns Display label or em dash when not found
 */
export function getSelectOptionLabel(
  options: SelectOption[],
  value: number | string,
): string {
  const match = options.find((option) => option.value === value);
  return match?.label ?? '—';
}
