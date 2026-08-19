import {
  AdditionalCostType,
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

/** Sentinel value for the custom/other target crop option. */
export const CUSTOM_CROP_OPTION = '__custom__';

export const TARGET_CROP_OPTIONS: SelectOption[] = [
  { value: 'Maize', label: 'Maize' },
  { value: 'Rice', label: 'Rice' },
  { value: 'Cassava', label: 'Cassava' },
  { value: 'Soybean', label: 'Soybean' },
  { value: 'Wheat', label: 'Wheat' },
  { value: 'Tomato', label: 'Tomato' },
  { value: 'Cocoa', label: 'Cocoa' },
  { value: CUSTOM_CROP_OPTION, label: 'Custom / Other' },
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
  [InputPackageRepaymentMode.REVENUE_SHARE]: 'Revenue-based',
});

export const REPAYMENT_FREQUENCY_OPTIONS = buildEnumOptions(RepaymentFrequency, {
  [RepaymentFrequency.DAILY]: 'Daily',
  [RepaymentFrequency.WEEKLY]: 'Weekly',
  [RepaymentFrequency.MONTHLY]: 'Monthly',
  [RepaymentFrequency.QUARTERLY]: 'Quarterly',
  [RepaymentFrequency.YEARLY]: 'Yearly',
});

export const RISK_CATEGORY_OPTIONS = buildEnumOptions(RiskCategory, {
  [RiskCategory.LOW]: 'Low',
  [RiskCategory.MEDIUM]: 'Medium',
  [RiskCategory.HIGH]: 'High',
});

export const ADDITIONAL_COST_TYPE_OPTIONS = buildEnumOptions(AdditionalCostType, {
  [AdditionalCostType.LOGISTICS]: 'Logistics',
  [AdditionalCostType.LABOR]: 'Labor',
  [AdditionalCostType.INSURANCE]: 'Insurance',
  [AdditionalCostType.SERVICE]: 'Service',
  [AdditionalCostType.OTHER]: 'Other',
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

/**
 * Returns true when a target crop value is one of the predefined (non-custom) options.
 *
 * @param value - Target crop value from form state
 * @returns Whether the value matches a predefined crop option
 */
export function isPredefinedTargetCrop(value: string): boolean {
  if (!value.trim() || value === CUSTOM_CROP_OPTION) {
    return false;
  }
  return TARGET_CROP_OPTIONS.some(
    (option) => option.value !== CUSTOM_CROP_OPTION && option.value === value,
  );
}
