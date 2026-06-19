import type { CreatePackageFormState, CreatePackageInputItem } from './createPackageTypes';
import { parsePackageNumericValue } from './createPackageTypes';
import {
  REPAYMENT_MODEL_OPTIONS,
  RISK_CATEGORY_OPTIONS,
  SUBSCRIPTION_TYPE_OPTIONS,
  type SelectOption,
} from './data/packageSelectOptions';

import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type { GetProductsResponse } from '@/services/organization/type';
import {
  InputSubScriptionType,
} from '@/utils/functions/Enums';


type ProductRow = GetProductsResponse['data'][number];

type CategoryOption = {
  id: number;
  label: string;
};

type InputDetail = GetPackagesDetailsResponse['data'];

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
 * Builds a best-effort edit form from the package detail payload.
 *
 * Note: the backend response does not include certain numeric IDs
 * required by the create/update payload (e.g. repaymentFrequency,
 * commitmentType). Those fields are intentionally set to 0 so the user
 * must re-pick them before saving.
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
        amount: String(cost.amount),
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

  const additionalCostsSum = additionalCosts.reduce(
    (sum, cost) => sum + parsePackageNumericValue(cost.amount),
    0,
  );
  const totalFinancingValue = detail.financialStructure.totalFinancingValue ?? 0;
  const basePackageValue = Math.max(0, totalFinancingValue - additionalCostsSum);

  return {
    name: detail.name ?? '',
    inputFinancingCategoryId: resolveCategoryId(detail.financingCategory, categoryOptions),
    subScriptionType: resolvedSubscriptionFallback,
    inputTarget: detail.inputTarget ?? '',
    inputSeason: detail.inputSeason ?? '',
    structure,
    inputItems,
    monetaryAmount: structure === 'monetary' ? String(basePackageValue) : '',
    totalPackageValue: structure === 'physical' ? String(basePackageValue) : '',
    commitmentRequired: detail.financialStructure.commitmentRequired,
    commitmentType: 0,
    commitmentValue: String(detail.financialStructure.commitmentValue ?? 0),
    repaymentValue: String(detail.financialStructure.repaymentValue ?? 0),
    repaymentFrequency: 0,
    paybackWalletId: detail.walletProviderId ?? 0,
    repaymentRequired: true,
    repaymentModel: repaymentModel,
    riskCategory: riskCategory,
    additionalCostsEnabled,
    additionalCosts,
  };
};

