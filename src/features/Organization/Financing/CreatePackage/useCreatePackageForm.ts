import { useCallback, useState } from 'react';

import {
  createInitialCreatePackageForm,
  type CreatePackageFormState,
  type CreatePackageStep,
} from './createPackageTypes';

/**
 * Manages step and form state for the create-package wizard.
 */
export function useCreatePackageForm(): {
  step: CreatePackageStep;
  setStep: React.Dispatch<React.SetStateAction<CreatePackageStep>>;
  form: CreatePackageFormState;
  patchForm: (patch: Partial<CreatePackageFormState>) => void;
  setForm: React.Dispatch<React.SetStateAction<CreatePackageFormState>>;
  resetWizard: () => void;
} {
  const [step, setStep] = useState<CreatePackageStep>(1);
  const [form, setForm] = useState<CreatePackageFormState>(() => createInitialCreatePackageForm());

  const patchForm = useCallback((patch: Partial<CreatePackageFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetWizard = useCallback(() => {
    setStep(1);
    setForm(createInitialCreatePackageForm());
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
