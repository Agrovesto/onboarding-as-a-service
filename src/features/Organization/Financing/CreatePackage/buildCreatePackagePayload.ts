import {
  computeAdditionalCostsTotal,
  computeProductValue,
  computeTotalPackageValue,
  mapStructureToPackageStructure,
  parsePackageNumericValue,
  type CreatePackageFormState,
} from './createPackageTypes';

import type { CreatePackagePayload } from '@/services/organization/input-financing/inputfinancing.service.types';
import { AdditionalCostType, CommitmentType } from '@/utils/functions/Enums';

/**
 * Converts UI commitment value to API format based on commitment type.
 *
 * @param commitmentType - CommitmentType enum value
 * @param rawValue - User-entered commitment value
 * @returns API-ready commitment value
 */
function mapCommitmentValue(commitmentType: number, rawValue: string): number {
  const parsed = parsePackageNumericValue(rawValue);
  if (commitmentType === Number(CommitmentType.PERCENTAGE_OF_TOTAL_VALUE)) {
    return parsed / 100;
  }
  return parsed;
}

/**
 * Builds the create-package API payload from wizard form state.
 *
 * @param form - Completed wizard form state
 * @returns Payload for createInputPackage
 */
export function buildCreatePackagePayload(form: CreatePackageFormState): CreatePackagePayload {
  const productValue = computeProductValue(form);
  const additionalCostsTotal = computeAdditionalCostsTotal(form);
  const totalPackageValue = computeTotalPackageValue(form);

  const inputPackageItems =
    form.structure === 'physical'
      ? form.inputItems.map((item) => ({
          organizationProductId: item.organizationProductId,
          quantity: parsePackageNumericValue(item.quantity),
          unitCost: parsePackageNumericValue(item.unitCost),
        }))
      : [];

  const additionalCosts =
    form.additionalCostsEnabled && form.additionalCosts.length > 0
      ? form.additionalCosts.map((cost) => ({
          name: cost.name.trim(),
          description: '',
          amount: parsePackageNumericValue(cost.amount),
          type: AdditionalCostType.OTHER,
        }))
      : [];

  let resolvedTotalPackageValue = productValue + additionalCostsTotal;
  if (form.structure === 'monetary') {
    resolvedTotalPackageValue = parsePackageNumericValue(form.monetaryAmount);
  } else if (totalPackageValue > 0) {
    resolvedTotalPackageValue = totalPackageValue;
  }

  return {
    name: form.name.trim(),
    inputFinancingConfigurationId: form.inputFinancingConfigurationId,
    subScriptionType: form.subScriptionType,
    inputTarget: form.inputTarget.trim(),
    inputSeason: form.inputSeason.trim(),
    packageStructure: mapStructureToPackageStructure(form.structure),
    inputPackageItems,
    additionalCosts,
    totalPackageValue: resolvedTotalPackageValue,
    commitmentRequired: form.commitmentRequired,
    commitmentType: form.commitmentRequired ? form.commitmentType : 0,
    commitmentValue: form.commitmentRequired
      ? mapCommitmentValue(form.commitmentType, form.commitmentValue)
      : 0,
    paybackWalletId: form.paybackWalletId,
    repaymentRequired: form.repaymentRequired,
    repaymentValue: parsePackageNumericValue(form.repaymentValue),
    repaymentModel: form.repaymentModel,
    repaymentFrequency: form.repaymentFrequency,
    riskCategory: form.riskCategory,
    currency: 'NGN',
    totalFinancingValue: resolvedTotalPackageValue,
  };
}
