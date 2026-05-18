import { useCallback, useState } from 'react';

import type { CreateLocationWizardFormInput } from './buildCreateLocationPayload';
import { DEFAULT_LOCATION_STATUS } from './createLocationWizardTypes';
import type { WizardStep } from './createLocationWizardTypes';

export function createInitialWizardForm(): CreateLocationWizardFormInput {
  return {
    locationName: '',
    locationStatus: DEFAULT_LOCATION_STATUS,
    locationTypeId: 0,
    ownerShip: '',
    moduleIds: [],
    stateId: 0,
    lgaId: 0,
    wardName: '',
    addressLine: '',
    latitude: 0,
    longitude: 0,
    storageCategoryIds: [],
    capacity: 0,
    capacityType: 'MT',
    hasTemperatureControl: true,
    temperatureControlTypeId: 0,
    dateOfCommissioning: '',
    mainAgentUserId: '',
    supportinAgentUserId: '',
  };
}

export function useOrganizationLocationWizardForm(): {
  step: WizardStep;
  setStep: React.Dispatch<React.SetStateAction<WizardStep>>;
  form: CreateLocationWizardFormInput;
  patchForm: (patch: Partial<CreateLocationWizardFormInput>) => void;
  setForm: React.Dispatch<React.SetStateAction<CreateLocationWizardFormInput>>;
  resetWizard: () => void;
} {
  const [step, setStep] = useState<WizardStep>(1);
  const [form, setForm] = useState<CreateLocationWizardFormInput>(() => createInitialWizardForm());

  const patchForm = useCallback((patch: Partial<CreateLocationWizardFormInput>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetWizard = useCallback(() => {
    setStep(1);
    setForm(createInitialWizardForm());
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
