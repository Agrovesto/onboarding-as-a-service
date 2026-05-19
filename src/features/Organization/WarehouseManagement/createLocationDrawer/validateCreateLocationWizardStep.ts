import toast from 'react-hot-toast';

import type { CreateLocationWizardFormInput } from './buildCreateLocationPayload';
import { WAREHOUSE_LOCATION_STATUS_OPTIONS, type WizardStep } from './createLocationWizardTypes';

export interface WizardValidationContext {
  form: CreateLocationWizardFormInput;
  requireOwnership: boolean;
  /** Raw latitude string from step 3 UI; when set, validation uses `Number(...)` instead of `form.latitude`. */
  latitudeInput?: string;
  /** Raw longitude string from step 3 UI. */
  longitudeInput?: string;
  /** Raw capacity string from step 5 UI. */
  capacityInputString?: string;
}

/**
 * Validates the current wizard step; shows toast on first failure.
 *
 * @param step - Current step (1–5); step 6 is review and validated on submit only.
 * @param ctx - Form snapshot and flags (e.g. `requireOwnership` for warehouse variant).
 * @returns True when the step can be left forward.
 */
export function validateCreateLocationWizardStep(step: WizardStep, ctx: WizardValidationContext): boolean {
  const { form, requireOwnership, latitudeInput, longitudeInput, capacityInputString } = ctx;
  if (step === 1) {
    if (!form.locationName.trim()) {
      toast.error('Warehouse name is required');
      return false;
    }
    if (!form.locationTypeId || form.locationTypeId <= 0) {
      toast.error('Please select location type');
      return false;
    }
    if (requireOwnership && !form.ownerShipType.trim()) {
      toast.error('Please select warehouse ownership type');
      return false;
    }
    return true;
  }
  if (step === 2) {
    if (form.moduleIds.length === 0) {
      toast.error('Select at least one module');
      return false;
    }
    return true;
  }
  if (step === 3) {
    if (!form.stateId) {
      toast.error('Please select state');
      return false;
    }
    if (!form.lgaId) {
      toast.error('Please select LGA');
      return false;
    }
    if (!form.wardId || form.wardId <= 0) {
      toast.error('Please select ward');
      return false;
    }
    if (!form.addressLine.trim()) {
      toast.error('Full address is required');
      return false;
    }
    const lat =
      latitudeInput !== undefined && latitudeInput.trim() !== ''
        ? Number(latitudeInput)
        : form.latitude;
    const lng =
      longitudeInput !== undefined && longitudeInput.trim() !== ''
        ? Number(longitudeInput)
        : form.longitude;
    if (!Number.isFinite(lat)) {
      toast.error('Latitude must be a valid number');
      return false;
    }
    if (!Number.isFinite(lng)) {
      toast.error('Longitude must be a valid number');
      return false;
    }
    return true;
  }
  if (step === 4) {
    if (form.storageCategoryIds.length === 0) {
      toast.error('Select at least one storage category');
      return false;
    }
    return true;
  }
  if (step === 5) {
    const statusTrimmed = form.locationStatus.trim();
    if (statusTrimmed === '') {
      toast.error('Please select warehouse status');
      return false;
    }
    if (!(WAREHOUSE_LOCATION_STATUS_OPTIONS as readonly string[]).includes(statusTrimmed)) {
      toast.error('Please select a valid warehouse status');
      return false;
    }
    const cap =
      capacityInputString !== undefined && capacityInputString.trim() !== ''
        ? Number(capacityInputString.replace(/[^\d.]/g, ''))
        : form.capacity;
    if (!Number.isFinite(cap) || cap < 0) {
      toast.error('Storage capacity must be a valid non-negative number');
      return false;
    }
    if (!form.capacityType.trim()) {
      toast.error('Please select a capacity unit');
      return false;
    }
    if (form.hasTemperatureControl && (!form.temperatureControlTypeId || form.temperatureControlTypeId <= 0)) {
      toast.error('Please select temperature type');
      return false;
    }
    if (!form.dateOfCommissioning.trim()) {
      toast.error('Date of commissioning is required');
      return false;
    }
    return true;
  }
  return true;
}
