import { useCallback, useState } from 'react';

import { createInitialProductWizardForm, type ProductWizardStep } from './createProductWizardTypes';

import type { CreateProductWizardFormState } from '@/utils/warehouseProducts';

export function useCreateProductWizardForm(): {
  step: ProductWizardStep;
  setStep: React.Dispatch<React.SetStateAction<ProductWizardStep>>;
  form: CreateProductWizardFormState;
  patchForm: (patch: Partial<CreateProductWizardFormState>) => void;
  setForm: React.Dispatch<React.SetStateAction<CreateProductWizardFormState>>;
  resetWizard: () => void;
} {
  const [step, setStep] = useState<ProductWizardStep>(1);
  const [form, setForm] = useState<CreateProductWizardFormState>(() => createInitialProductWizardForm());

  const patchForm = useCallback((patch: Partial<CreateProductWizardFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetWizard = useCallback(() => {
    setStep(1);
    setForm(createInitialProductWizardForm());
  }, []);

  return {
    step,
    setStep,
    form,
    patchForm,
    setForm,
    resetWizard,
  };
}
