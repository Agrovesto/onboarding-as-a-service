import type { CreateProductWizardFormState } from '@/utils/warehouseProducts';

export type ProductWizardStep = 1 | 2 | 3;

export type { CreateProductWizardFormState };

export function createInitialProductWizardForm(): CreateProductWizardFormState {
  return {
    productName: '',
    productCode: '',
    productCategoryId: 0,
    season: '',
    unitType: '',
    minimumOrderQuantity: '',
    maximumOrderQuantity: '',
    description: '',
  };
}
