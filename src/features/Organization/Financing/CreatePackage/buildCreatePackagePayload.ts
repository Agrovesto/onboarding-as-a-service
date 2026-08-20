import {
  isValidCommitmentType,
  mapCommitmentValueToApi,
  resolveCommitmentTypeForApi,
} from './commitmentTypeHelpers';
import {
  computeBasePackageValue,
  computeTotalFinancingValue,
  mapStructureToPackageStructure,
  parsePackageNumericValue,
  resolveInputTargetValue,
  type CreatePackageFormState,
} from './createPackageTypes';


import { mapDateOnlyToIsoDateTime } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { CreatePackagePayload } from '@/services/organization/input-financing/inputfinancing.service.types';

/**
 * Builds the create-package API payload from wizard form state.
 *
 * @param form - Completed wizard form state
 * @returns Payload for createInputPackage
 */
export function buildCreatePackagePayload(form: CreatePackageFormState): CreatePackagePayload {
  const basePackageValue = computeBasePackageValue(form);
  const totalFinancingValue = computeTotalFinancingValue(form);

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
          description: cost.description.trim(),
          amount: parsePackageNumericValue(cost.amount),
        }))
      : [];

  const { repaymentRequired } = form;
  const commitmentType = resolveCommitmentTypeForApi(
    form.commitmentRequired,
    form.commitmentType,
  );

  return {
    name: form.name.trim(),
    inputFinancingCategoryId: form.inputFinancingCategoryId,
    subScriptionType: form.subScriptionType,
    inputTarget: resolveInputTargetValue(form),
    inputSeason: form.inputSeason.trim(),
    packageStructure: mapStructureToPackageStructure(form.structure),
    inputPackageItems,
    totalPackageValue: basePackageValue,
    commitmentRequired: form.commitmentRequired,
    repaymentRequired,
    commitmentType,
    commitmentValue: isValidCommitmentType(commitmentType)
      ? mapCommitmentValueToApi(commitmentType, form.commitmentValue)
      : 0,
    paybackWalletId: repaymentRequired ? form.paybackWalletId : 0,
    repaymentFrequency: repaymentRequired ? form.repaymentFrequency : 0,
    repaymentDuration: repaymentRequired ? form.repaymentDuration : 0,
    repaymentGracePeriod: repaymentRequired
      ? mapDateOnlyToIsoDateTime(form.gracePeriod)
      : '',
    repaymentModel: repaymentRequired ? form.repaymentModel : 0,
    repaymentValue: repaymentRequired ? parsePackageNumericValue(form.repaymentValue) : 0,
    riskCategory: form.riskCategory,
    additionalCosts,
    totalFinancingValue,
  };
}
