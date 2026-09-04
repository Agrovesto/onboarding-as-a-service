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
 * Uncaptured optional fields (commitment / repayment sections off, empty
 * descriptions) are sent as null rather than 0 or empty string.
 *
 * @param form - Completed wizard form state
 * @returns Payload for createInputPackage / updateInputPackage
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
      ? form.additionalCosts.map((cost) => {
          const description = cost.description.trim();
          return {
            name: cost.name.trim(),
            description: description !== '' ? description : null,
            amount: parsePackageNumericValue(cost.amount),
          };
        })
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
    commitmentValue:
      commitmentType != null && isValidCommitmentType(commitmentType)
        ? mapCommitmentValueToApi(commitmentType, form.commitmentValue)
        : null,
    paybackWalletId: repaymentRequired ? form.paybackWalletId : null,
    repaymentFrequency: repaymentRequired ? form.repaymentFrequency : null,
    repaymentDuration: repaymentRequired ? form.repaymentDuration : null,
    repaymentGracePeriod: repaymentRequired
      ? mapDateOnlyToIsoDateTime(form.gracePeriod)
      : null,
    repaymentModel: repaymentRequired ? form.repaymentModel : null,
    repaymentValue: repaymentRequired ? parsePackageNumericValue(form.repaymentValue) : null,
    riskCategory: form.riskCategory,
    additionalCosts,
    totalFinancingValue,
  };
}
