import type { CreateLocationPayload } from '@/services/organization/type';

export interface CreateLocationWizardFormInput {
  locationName: string;
  locationStatus: string;
  locationTypeId: number;
  ownerShip: string;
  moduleIds: number[];
  stateId: number;
  lgaId: number;
  wardName: string;
  addressLine: string;
  latitude: number;
  longitude: number;
  storageCategoryIds: number[];
  capacity: number;
  capacityType: string;
  hasTemperatureControl: boolean;
  temperatureControlTypeId: number;
  dateOfCommissioning: string;
  mainAgentUserId: string;
  supportinAgentUserId: string;
}

/**
 * Combines ward label with full address for APIs that do not accept a separate ward id.
 */
export function composeAddressWithWard(wardName: string, addressLine: string): string {
  const ward = wardName.trim();
  const addr = addressLine.trim();
  if (ward !== '' && addr !== '') {
    return `${ward}, ${addr}`;
  }
  return addr !== '' ? addr : ward;
}

/**
 * Builds the API payload for create/edit location from wizard form values.
 */
export function buildCreateLocationPayload(form: CreateLocationWizardFormInput): CreateLocationPayload {
  const temperatureControlTypeId = form.hasTemperatureControl ? form.temperatureControlTypeId : 0;
  return {
    locationName: form.locationName.trim(),
    locationStatus: form.locationStatus.trim() !== '' ? form.locationStatus.trim() : 'Active',
    locationTypeId: form.locationTypeId,
    latitude: form.latitude,
    longitude: form.longitude,
    capacity: form.capacity,
    capacityType: form.capacityType.trim(),
    stateId: form.stateId,
    lgaId: form.lgaId,
    address: composeAddressWithWard(form.wardName, form.addressLine),
    ownerShip: form.ownerShip.trim(),
    dateOfCommissioning: form.dateOfCommissioning.trim(),
    hasTemperatureControl: form.hasTemperatureControl,
    temperatureControlTypeId,
    moduleIds: [...form.moduleIds],
    storageCategoryIds: [...form.storageCategoryIds],
    mainAgentUserId: form.mainAgentUserId,
    supportinAgentUserId: form.supportinAgentUserId,
  };
}
