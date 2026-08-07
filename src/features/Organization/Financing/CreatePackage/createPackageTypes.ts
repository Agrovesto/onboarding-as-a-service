import toast from 'react-hot-toast';

import { InputStructureType } from '@/utils/functions/Enums';

export type CreatePackageStep = 1 | 2 | 3 | 4;

export type PackageStructureMode = 'physical' | 'monetary';

export type CreatePackageInputItem = {
  id: string;
  organizationProductId: number;
  productName: string;
  unitType: string;
  quantity: string;
  unitCost: string;
  isExpanded: boolean;
};

export type CreatePackageAdditionalCost = {
  id: string;
  name: string;
  amount: string;
};

export type CreatePackageFormState = {
  name: string;
  inputFinancingCategoryId: number;
  subScriptionType: number;
  inputTarget: string;
  inputSeason: string;
  structure: PackageStructureMode;
  inputItems: CreatePackageInputItem[];
  monetaryAmount: string;
  totalPackageValue: string;
  commitmentRequired: boolean;
  commitmentType: number;
  commitmentValue: string;
  repaymentValue: string;
  repaymentFrequency: number;
  paybackWalletId: number;
  repaymentRequired: boolean;
  repaymentModel: number;
  riskCategory: number;
  additionalCostsEnabled: boolean;
  additionalCosts: CreatePackageAdditionalCost[];
};

/**
 * Returns the initial empty state for the create-package wizard.
 */
export function createInitialCreatePackageForm(): CreatePackageFormState {
  return {
    name: '',
    inputFinancingCategoryId: 0,
    subScriptionType: 0,
    inputTarget: '',
    inputSeason: '',
    structure: 'physical',
    inputItems: [],
    monetaryAmount: '',
    totalPackageValue: '',
    commitmentRequired: false,
    commitmentType: 0,
    commitmentValue: '',
    repaymentValue: '',
    repaymentFrequency: 0,
    paybackWalletId: 0,
    repaymentRequired: true,
    repaymentModel: 0,
    riskCategory: 0,
    additionalCostsEnabled: false,
    additionalCosts: [],
  };
}

/**
 * Parses a numeric string; returns 0 when invalid.
 *
 * @param value - Raw input string
 * @returns Parsed number or 0
 */
export function parsePackageNumericValue(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Computes product value from physical items or monetary amount.
 *
 * @param form - Current wizard form state
 * @returns Product value in NGN
 */
export function computeProductValue(form: CreatePackageFormState): number {
  if (form.structure === 'monetary') {
    return parsePackageNumericValue(form.monetaryAmount);
  }
  return form.inputItems.reduce((sum, item) => {
    const quantity = parsePackageNumericValue(item.quantity);
    const unitCost = parsePackageNumericValue(item.unitCost);
    return sum + quantity * unitCost;
  }, 0);
}

/**
 * Computes total additional costs from enabled cost rows.
 *
 * @param form - Current wizard form state
 * @returns Sum of additional cost amounts
 */
export function computeAdditionalCostsTotal(form: CreatePackageFormState): number {
  if (!form.additionalCostsEnabled) {
    return 0;
  }
  return form.additionalCosts.reduce(
    (sum, cost) => sum + parsePackageNumericValue(cost.amount),
    0,
  );
}

/**
 * Computes the base package value before additional costs (manual override, product sum, or monetary amount).
 *
 * @param form - Current wizard form state
 * @returns Base package value in NGN
 */
export function computeBasePackageValue(form: CreatePackageFormState): number {
  if (form.structure === 'monetary') {
    return parsePackageNumericValue(form.monetaryAmount);
  }

  const explicitTotal = parsePackageNumericValue(form.totalPackageValue);
  if (explicitTotal > 0) {
    return explicitTotal;
  }

  return computeProductValue(form);
}

/**
 * Computes total financing value (base package value + additional costs).
 *
 * @param form - Current wizard form state
 * @returns Total financing value
 */
export function computeTotalFinancingValue(form: CreatePackageFormState): number {
  return computeBasePackageValue(form) + computeAdditionalCostsTotal(form);
}

/**
 * Computes total package value (product + additional costs).
 *
 * @param form - Current wizard form state
 * @returns Total financing value (alias for {@link computeTotalFinancingValue})
 */
export function computeTotalPackageValue(form: CreatePackageFormState): number {
  return computeTotalFinancingValue(form);
}

/**
 * Maps UI structure mode to API packageStructure enum value.
 *
 * @param structure - Wizard structure mode
 * @returns InputStructureType enum value
 */
export function mapStructureToPackageStructure(structure: PackageStructureMode): number {
  return structure === 'monetary' ? InputStructureType.MONETARY : InputStructureType.PHYSICAL;
}

/**
 * Validates the current create-package wizard step; shows toast on first failure.
 *
 * @param step - Current step (1–4)
 * @param form - Form snapshot
 * @returns True when the step can advance or submit
 */
export function validateCreatePackageStep(
  step: CreatePackageStep,
  form: CreatePackageFormState,
): boolean {
  if (step === 1) {
    if (!form.name.trim()) {
      toast.error('Package name is required.');
      return false;
    }
    if (!form.inputFinancingCategoryId || form.inputFinancingCategoryId <= 0) {
      toast.error('Please select a financing category.');
      return false;
    }
    if (!form.subScriptionType || form.subScriptionType <= 0) {
      toast.error('Please select a subscription type.');
      return false;
    }
    if (!form.inputTarget.trim()) {
      toast.error('Please select a target crop.');
      return false;
    }
    if (!form.inputSeason.trim()) {
      toast.error('Please select a production season.');
      return false;
    }
    return true;
  }

  if (step === 2) {
    if (form.structure === 'monetary') {
      const amount = parsePackageNumericValue(form.monetaryAmount);
      if (amount <= 0) {
        toast.error('Please enter a valid amount.');
        return false;
      }
      return true;
    }

    if (form.inputItems.length === 0) {
      toast.error('Please add at least one product.');
      return false;
    }

    for (const item of form.inputItems) {
      if (!item.organizationProductId || item.organizationProductId <= 0) {
        toast.error('Each input must have a product selected.');
        return false;
      }
      const quantity = parsePackageNumericValue(item.quantity);
      const unitCost = parsePackageNumericValue(item.unitCost);
      if (quantity <= 0) {
        toast.error(`Please enter a valid quantity for ${item.productName || 'product'}.`);
        return false;
      }
      if (unitCost < 0) {
        toast.error(`Please enter a valid unit cost for ${item.productName || 'product'}.`);
        return false;
      }
    }
    return true;
  }

  if (step === 3) {
    if (form.structure === 'monetary') {
      const amount = parsePackageNumericValue(form.monetaryAmount);
      if (amount <= 0) {
        toast.error('Total package value is required for monetary packages.');
        return false;
      }
    }

    if (form.commitmentRequired) {
      if (!form.commitmentType || form.commitmentType <= 0) {
        toast.error('Please select a commitment type.');
        return false;
      }
      const commitmentValue = parsePackageNumericValue(form.commitmentValue);
      if (commitmentValue <= 0) {
        toast.error('Please enter a valid commitment value.');
        return false;
      }
    }

    const repaymentValue = parsePackageNumericValue(form.repaymentValue);
    if (repaymentValue < 0) {
      toast.error('Please enter a valid repayment value.');
      return false;
    }
    if (form.repaymentFrequency && form.repaymentFrequency < 0) {
      toast.error('Please select a repayment duration.');
      return false;
    }
    if (repaymentValue > 0 && (!form.paybackWalletId || form.paybackWalletId <= 0)) {
      toast.error('Please select a payback wallet.');
      return false;
    }
    if (repaymentValue > 0 && (!form.repaymentModel || form.repaymentModel <= 0)) {
      toast.error('Please select a repayment model.');
      return false;
    }
    if (!form.riskCategory || form.riskCategory <= 0) {
      toast.error('Please select a risk category.');
      return false;
    }

    if (form.additionalCostsEnabled) {
      if (form.additionalCosts.length === 0) {
        toast.error('Please add at least one additional cost.');
        return false;
      }
      for (const cost of form.additionalCosts) {
        if (!cost.name.trim()) {
          toast.error('Each additional cost must have a title.');
          return false;
        }
        if (parsePackageNumericValue(cost.amount) <= 0) {
          toast.error('Each additional cost must have a valid amount.');
          return false;
        }
      }
    }
    return true;
  }

  return true;
}
