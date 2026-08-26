import {
  isValidCommitmentType,
  mapCommitmentValueFromApi,
  resolveCommitmentTypeFromDetail,
} from './commitmentTypeHelpers';
import type { CreatePackageFormState, CreatePackageInputItem } from './createPackageTypes';
import { parsePackageNumericValue } from './createPackageTypes';
import {
  REPAYMENT_MODEL_OPTIONS,
  RISK_CATEGORY_OPTIONS,
  SUBSCRIPTION_TYPE_OPTIONS,
  isPredefinedTargetCrop,
  type SelectOption,
} from './data/packageSelectOptions';

import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import {
  AdditionalCostType,
  CommitmentType,
  InputSubScriptionType,
} from '@/utils/functions/Enums';


type ProductRow = GetProductsResponse['data'][number];

type CategoryOption = {
  id: number;
  label: string;
};

type InputDetail = GetPackagesDetailsResponse['data'];

/**
 * Extracts the numeric repayment duration from a display string (e.g. "6 Months" → 6).
 *
 * @param repaymentPeriod - Human-readable period from package detail
 * @returns Numeric duration for the update payload, or 0 when unavailable
 */
const parseRepaymentDurationFromPeriod = (repaymentPeriod: string | undefined): number => {
  const trimmed = repaymentPeriod?.trim() ?? '';
  if (!trimmed) {
    return 0;
  }
  const match = trimmed.match(/^(\d+(?:\.\d+)?)/);
  if (match == null) {
    return 0;
  }
  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.round(parsed);
};

const resolveEnumValueByLabel = (label: string | undefined, options: SelectOption[]): number => {
  const normalized = label?.trim().toLowerCase();
  if (!normalized) return 0;

  const match = options.find((option) => option.label.trim().toLowerCase() === normalized);
  if (match != null && typeof match.value === 'number') {
    return match.value;
  }
  return 0;
};

const resolveCategoryId = (
  financingCategory: string | undefined,
  categoryOptions: CategoryOption[],
): number => {
  const normalized = financingCategory?.trim().toLowerCase();
  if (!normalized) return 0;

  return (
    categoryOptions.find((category) => category.label.trim().toLowerCase() === normalized)?.id ?? 0
  );
};

/**
 * Maps API commitment fields onto the edit-form display string.
 *
 * @param commitmentType - Resolved CommitmentType enum, or 0 when unknown
 * @param apiCommitmentPercentage - Percent from the API when present (e.g. 5 = 5%)
 * @param apiCommitmentValue - Absolute commitment value in Naira from the API
 * @returns Form-ready commitment value string
 */
const resolveCommitmentValueForEditForm = (
  commitmentType: CommitmentType | 0,
  apiCommitmentPercentage: number | undefined,
  apiCommitmentValue: number,
): string => {
  if (!isValidCommitmentType(commitmentType)) {
    return String(apiCommitmentValue);
  }
  if (
    commitmentType === CommitmentType.PERCENTAGE_OF_TOTAL_VALUE &&
    apiCommitmentPercentage != null &&
    Number.isFinite(apiCommitmentPercentage)
  ) {
    return String(Math.round(apiCommitmentPercentage));
  }
  return mapCommitmentValueFromApi(commitmentType, apiCommitmentValue);
};

/**
 * Builds a best-effort edit form from the package detail payload.
 *
 * Note: the backend response does not always include certain numeric IDs
 * required by the create/update payload (e.g. repaymentFrequency,
 * commitmentType). Those fields fall back to 0 when labels cannot be
 * resolved so the user must re-pick them before saving.
 */
export const buildEditPackageForm = (
  detail: InputDetail,
  categoryOptions: CategoryOption[],
  products: ProductRow[],
): CreatePackageFormState => {
  const isPhysical = Array.isArray(detail.packageInputs) && detail.packageInputs.length > 0;
  const structure = isPhysical ? 'physical' : 'monetary';

  const inputItems: CreatePackageInputItem[] = isPhysical
    ? detail.packageInputs.map((input) => {
        const product = products.find((p) => p.id === input.organizationProductId) ?? null;
        return {
          id: `input-item-edit-${input.inputId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          organizationProductId: input.organizationProductId,
          productName: product?.productName ?? `Product #${input.organizationProductId}`,
          unitType: product?.unitType ?? '',
          quantity: String(input.quantity),
          unitCost: String(input.unitCost),
          isExpanded: true,
        };
      })
    : [];

  const additionalCostsEnabled = Array.isArray(detail.additionalCosts) && detail.additionalCosts.length > 0;

  const additionalCosts = additionalCostsEnabled
    ? detail.additionalCosts.map((cost) => ({
        id: `additional-cost-edit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cost.name,
        description: '',
        amount: String(cost.amount),
        type: AdditionalCostType.OTHER,
      }))
    : [];

  const subcriptionTypeLabel = detail.subscriptionType?.trim();
  const subScriptionType = resolveEnumValueByLabel(
    subcriptionTypeLabel,
    SUBSCRIPTION_TYPE_OPTIONS,
  );
  // Fallback when subscriptionType comes in an unexpected casing.
  const resolvedSubscriptionFallback =
    subScriptionType > 0 ? subScriptionType : subcriptionTypeLabel?.toLowerCase().includes('individual')
      ? InputSubScriptionType.INDIVIDUAL
      : InputSubScriptionType.MEMBERSHIP;

  const repaymentModel = resolveEnumValueByLabel(
    detail.financialStructure.repaymentModel,
    REPAYMENT_MODEL_OPTIONS,
  );

  const riskCategory = resolveEnumValueByLabel(
    detail.financialStructure.riskCategory,
    RISK_CATEGORY_OPTIONS,
  );

  const repaymentDuration = parseRepaymentDurationFromPeriod(
    detail.financialStructure.repaymentPeriod,
  );

  const additionalCostsSum = additionalCosts.reduce(
    (sum, cost) => sum + parsePackageNumericValue(cost.amount),
    0,
  );
  const totalFinancingValue = detail.financialStructure.totalFinancingValue ?? 0;
  const basePackageValue = Math.max(0, totalFinancingValue - additionalCostsSum);

  const inputTarget = detail.inputTarget ?? '';
  const isCustomCrop = Boolean(inputTarget) && !isPredefinedTargetCrop(inputTarget);

  const repaymentValue = detail.financialStructure.repaymentValue ?? 0;
  const repaymentRequired = repaymentValue > 0;

  const commitmentType = resolveCommitmentTypeFromDetail(
    detail.financialStructure.commitmentType,
    detail.financialStructure.commitmentTypeLabel,
  );
  const apiCommitmentPercentage = detail.financialStructure.commitmentPercentage;
  const commitmentValue = resolveCommitmentValueForEditForm(
    commitmentType,
    apiCommitmentPercentage,
    detail.financialStructure.commitmentValue,
  );

  const rawGracePeriod = detail.financialStructure.repaymentGracePeriod ?? '';
  const gracePeriod = (() => {
    const trimmed = rawGracePeriod.trim();
    if (!trimmed) return '';
    const slice = trimmed.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(slice)) {
      return slice;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })();

  return {
    name: detail.name ?? '',
    inputFinancingCategoryId: resolveCategoryId(detail.financingCategory, categoryOptions),
    subScriptionType: resolvedSubscriptionFallback,
    inputTarget,
    customInputTarget: isCustomCrop ? inputTarget : '',
    inputSeason: detail.inputSeason ?? '',
    structure,
    inputItems,
    monetaryAmount: structure === 'monetary' ? String(basePackageValue) : '',
    totalPackageValue: structure === 'physical' ? String(basePackageValue) : '',
    commitmentRequired: detail.financialStructure.commitmentRequired,
    commitmentType,
    commitmentValue,
    repaymentValue: String(repaymentValue),
    repaymentDuration,
    repaymentFrequency: 0,
    gracePeriod,
    paybackWalletId: detail.walletProviderId ?? 0,
    repaymentRequired,
    repaymentModel,
    riskCategory,
    additionalCostsEnabled,
    additionalCosts,
  };
};
