import toast from 'react-hot-toast';

import type { ProductWizardStep } from './createProductWizardTypes';

import type { CreateProductWizardFormState } from '@/utils/warehouseProducts';
import { parseOptionalProductQuantity } from '@/utils/warehouseProducts';

/**
 * Validates the current product wizard step; shows toast on first failure.
 *
 * @param step - Current step (1–3).
 * @param form - Form snapshot.
 * @returns True when the step can advance or submit.
 */
export function validateCreateProductWizardStep(
  step: ProductWizardStep,
  form: CreateProductWizardFormState,
): boolean {
  if (step === 1) {
    if (!form.productName.trim()) {
      toast.error('Product name is required.');
      return false;
    }
    if (!form.productCode.trim()) {
      toast.error('SKU is required.');
      return false;
    }
    if (!form.productCategoryId || form.productCategoryId <= 0) {
      toast.error('Please select a category.');
      return false;
    }
    if (!form.season.trim()) {
      toast.error('Season tag is required.');
      return false;
    }
    return true;
  }
  if (step === 2) {
    if (!form.unitType.trim()) {
      toast.error('Please select a unit type.');
      return false;
    }
    const minQty = parseOptionalProductQuantity(form.minimumOrderQuantity);
    const maxQty = parseOptionalProductQuantity(form.maximumOrderQuantity);
    if (minQty > 0 && maxQty > 0 && minQty > maxQty) {
      toast.error('Minimum order quantity cannot exceed maximum.');
      return false;
    }
    return true;
  }
  if (step === 3) {
    if (!form.description.trim()) {
      toast.error('Product description is required.');
      return false;
    }
    return true;
  }
  return true;
}
