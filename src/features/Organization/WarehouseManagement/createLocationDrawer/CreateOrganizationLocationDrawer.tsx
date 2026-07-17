import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { buildCreateLocationPayload } from './buildCreateLocationPayload';
import { WAREHOUSE_OWNERSHIP_OPTIONS, type WizardStep, resolveWarehouseLocationStatusForForm } from './createLocationWizardTypes';
import { formatCommissioningDateForWizardInput } from './formatCommissioningDateForWizardInput';
import { normalizeLocationLovRows, resolveLovIdByLabel, type NormalizedLovOption } from './locationLovNormalize';
import StepBasicInfo from './steps/StepBasicInfo';
import StepCapacityOps from './steps/StepCapacityOps';
import StepLocationGeo from './steps/StepLocationGeo';
import StepModules from './steps/StepModules';
import StepReview from './steps/StepReview';
import StepStorageCategory from './steps/StepStorageCategory';
import { useOrganizationLocationWizardForm } from './useOrganizationLocationWizardForm';
import { validateCreateLocationWizardStep, type WizardValidationContext } from './validateCreateLocationWizardStep';

import { Add_Warehouse_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import type { Cities, States, Wards } from '@/services/admin/agents/types';
import {
  createLocation,
  createSubWarehouse,
  editLocation,
  editSubWarehouse,
  getLocationDetails,
  getLocationModulesLov,
  getLocationStorageCategoriesLov,
  getLocationTemperatureControlTypesLov,
  getLocationTypes,
} from '@/services/organization';
import type { GetLocationTypesResponse } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { resolveWarehouseLocationTypeId } from '@/utils/organizationWarehouse';
import { coalesceTrimmedWarehouseDetailString } from '@/utils/warehouseLocationDetail';

type LocationTypeRow = GetLocationTypesResponse['data'][number];

export interface CreateOrganizationLocationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
  variant?: 'default' | 'warehouse';
  mode?: 'create' | 'edit';
  locationId?: number;
  initialLocation?: {
    locationName: string;
    locationTypeId: number;
    stateId: number;
    lgaId: number;
    state?: string;
    lga?: string;
    address: string;
    capacity: number;
    capacityType: string | null;
  };
  /** Parent hub id when creating a sub-warehouse via create-sublocation. */
  parentLocationId?: number | null;
  /** Display name of the parent hub on sub-warehouse step 1. */
  parentWarehouseName?: string | null;
  /** Sub-warehouses use dedicated create/edit endpoints. */
  submitVariant?: 'standard' | 'subWarehouse';
}

function resolveDrawerTitle(
  editMode: boolean,
  warehouseVariant: boolean,
  isSubWarehouse: boolean,
): string {
  if (isSubWarehouse) {
    return editMode ? 'Edit Sub-warehouse' : 'Add Sub-warehouse';
  }
  if (editMode) {
    return warehouseVariant ? 'Edit Warehouse' : 'Edit Location';
  }
  return warehouseVariant ? 'Create Warehouse' : 'Create Location';
}

function resolveDrawerSubtitle(
  editMode: boolean,
  warehouseVariant: boolean,
  isSubWarehouse: boolean,
): string {
  if (isSubWarehouse) {
    return editMode
      ? 'Update this sub-warehouse configuration.'
      : 'Register a sub-warehouse and configure its operational settings.';
  }
  if (editMode) {
    return 'Update this location configuration.';
  }
  return warehouseVariant
    ? 'Register a warehouse and configure its operational settings.'
    : 'Set up a hub where inputs will be stored and distributed.';
}

function resolvePrimaryFooterLabel(
  currentStep: WizardStep,
  editMode: boolean,
  warehouseVariant: boolean,
  isSubWarehouse: boolean,
): string {
  if (currentStep !== 6) {
    return 'Continue';
  }
  if (isSubWarehouse) {
    return editMode ? 'Save changes' : 'Create sub-warehouse';
  }
  if (editMode) {
    return 'Save changes';
  }
  return warehouseVariant ? 'Create warehouse' : 'Create Location';
}

function resolveLocationSubmitSuccessMessage(
  editMode: boolean,
  warehouseVariant: boolean,
  apiMessage: string,
  isSubWarehouse: boolean,
): string {
  if (apiMessage.trim() !== '') {
    return apiMessage;
  }
  if (isSubWarehouse) {
    return editMode
      ? 'Sub-warehouse updated successfully.'
      : 'Sub-warehouse created successfully.';
  }
  if (editMode) {
    return warehouseVariant ? 'Warehouse updated successfully.' : 'Location updated successfully.';
  }
  return warehouseVariant ? 'Warehouse created successfully.' : 'Location created successfully.';
}

function resolveLocationSubmitErrorMessage(
  editMode: boolean,
  fallbackFromServer: string | undefined,
): string {
  if (typeof fallbackFromServer === 'string' && fallbackFromServer.trim() !== '') {
    return fallbackFromServer;
  }
  return editMode ? 'Failed to update location' : 'Failed to create location';
}

const mapLocationTypesToNormalizedOptions = (rows: LocationTypeRow[]): NormalizedLovOption[] =>
  rows.map((row) => ({
    id: row.id,
    label: row.type.trim() !== '' ? row.type.trim() : `Type ${row.id}`,
  }));

const CreateOrganizationLocationDrawer = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
  variant = 'default',
  mode = 'create',
  locationId,
  initialLocation,
  parentLocationId = null,
  parentWarehouseName = null,
  submitVariant = 'standard',
}: CreateOrganizationLocationDrawerProps) => {
  const isWarehouseVariant = variant === 'warehouse';
  const isEditMode = mode === 'edit';
  const isSubWarehouseSubmit = submitVariant === 'subWarehouse';
  const requireOwnership = isWarehouseVariant;

  const {
    step,
    setStep,
    form,
    patchForm,
    resetWizard,
  } = useOrganizationLocationWizardForm();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const [locationMetaLoad, setLocationMetaLoad] = useState<'idle' | 'loading' | 'ready'>('idle');

  const [locationTypeRows, setLocationTypeRows] = useState<LocationTypeRow[]>([]);
  const [moduleOptions, setModuleOptions] = useState<NormalizedLovOption[]>([]);
  const [storageOptions, setStorageOptions] = useState<NormalizedLovOption[]>([]);
  const [temperatureOptions, setTemperatureOptions] = useState<NormalizedLovOption[]>([]);

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLgaOpen, setIsLgaOpen] = useState(false);
  const [isWardOpen, setIsWardOpen] = useState(false);
  const [isLocationTypeOpen, setIsLocationTypeOpen] = useState(false);
  const [isLocationStatusOpen, setIsLocationStatusOpen] = useState(false);
  const [isTemperatureTypeOpen, setIsTemperatureTypeOpen] = useState(false);

  const [latStr, setLatStr] = useState('0');
  const [longStr, setLongStr] = useState('0');
  const [capacityInput, setCapacityInput] = useState('');

  const editHydratedRef = useRef(false);

  useEffect(() => {
    editHydratedRef.current = false;
  }, [locationId]);

  const locationTypeOptions = useMemo(
    () => mapLocationTypesToNormalizedOptions(locationTypeRows),
    [locationTypeRows],
  );

  const filteredStates = useMemo(
    () => states.filter((s) => s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())),
    [states, stateSearchTerm],
  );
  const filteredLgas = useMemo(
    () => cities.filter((c) => c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())),
    [cities, lgaSearchTerm],
  );
  const filteredWards = useMemo(
    () => wards.filter((w) => w.name.toLowerCase().includes(wardSearchTerm.toLowerCase())),
    [wards, wardSearchTerm],
  );

  const validationContext = useCallback((): WizardValidationContext => {
    return {
      form,
      requireOwnership,
      latitudeInput: latStr,
      longitudeInput: longStr,
      capacityInputString: capacityInput,
    };
  }, [capacityInput, form, latStr, longStr, requireOwnership]);

  useEffect(() => {
    if (isOpen) return;
    editHydratedRef.current = false;
    resetWizard();
    setLocationMetaLoad('idle');
    setLocationTypeRows([]);
    setModuleOptions([]);
    setStorageOptions([]);
    setTemperatureOptions([]);
    setStates([]);
    setCities([]);
    setWards([]);
    setSelectedState(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setIsStateOpen(false);
    setIsLgaOpen(false);
    setIsWardOpen(false);
    setIsLocationTypeOpen(false);
    setIsLocationStatusOpen(false);
    setIsTemperatureTypeOpen(false);
    setLatStr('0');
    setLongStr('0');
    setCapacityInput('');
  }, [isOpen, resetWizard]);

  useEffect(() => {
    if (!isOpen || isEditMode) return;
    resetWizard();
    setCapacityInput('');
    setLatStr('0');
    setLongStr('0');
    setSelectedState(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setCities([]);
    setWards([]);
  }, [isOpen, isEditMode, resetWizard]);

  useEffect(() => {
    if (!isOpen) return;
    const loadStates = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const res = await sharedApis.getStates({ businessCode });
        setStates(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    void loadStates();
  }, [isOpen, businessCode]);

  useEffect(() => {
    if (!isOpen || !businessCode) {
      setLocationMetaLoad('idle');
      return;
    }
    let cancelled = false;
    setLocationMetaLoad('loading');
    const run = async (): Promise<void> => {
      try {
        const [typesRes, modRes, stoRes, tmpRes] = await Promise.all([
          getLocationTypes({ businessCode }),
          getLocationModulesLov({ businessCode }),
          getLocationStorageCategoriesLov({ businessCode }),
          getLocationTemperatureControlTypesLov({ businessCode }),
        ]);
        if (cancelled) return;

        if (typesRes.succeeded && Array.isArray(typesRes.data)) {
          setLocationTypeRows(typesRes.data);
          if (isWarehouseVariant) {
            const warehouseId = resolveWarehouseLocationTypeId(typesRes.data);
            if (warehouseId == null) {
              toast.error('Warehouse location type is not configured for this organization.');
              patchForm({ locationTypeId: 0 });
            } else {
              patchForm({ locationTypeId: warehouseId });
            }
          }
        } else {
          toast.error(typesRes.message || 'Could not load location types');
          setLocationTypeRows([]);
        }

        const modRows = modRes.succeeded && Array.isArray(modRes.data) ? modRes.data : [];
        const stoRows = stoRes.succeeded && Array.isArray(stoRes.data) ? stoRes.data : [];
        const tmpRows = tmpRes.succeeded && Array.isArray(tmpRes.data) ? tmpRes.data : [];
        setModuleOptions(normalizeLocationLovRows(modRows));
        setStorageOptions(normalizeLocationLovRows(stoRows));
        setTemperatureOptions(normalizeLocationLovRows(tmpRows));

        if (!modRes.succeeded) {
          toast.error(modRes.message || 'Could not load location modules');
        }
        if (!stoRes.succeeded) {
          toast.error(stoRes.message || 'Could not load storage categories');
        }
        if (!tmpRes.succeeded) {
          toast.error(tmpRes.message || 'Could not load temperature control types');
        }
      } catch (error) {
        console.error('Error loading location metadata:', error);
        toast.error('Could not load location form data');
        setLocationTypeRows([]);
        setModuleOptions([]);
        setStorageOptions([]);
        setTemperatureOptions([]);
      } finally {
        if (!cancelled) {
          setLocationMetaLoad('ready');
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [businessCode, isOpen, isWarehouseVariant, patchForm]);

  useEffect(() => {
    if (!form.stateId || states.length === 0) return;
    const st = states.find((s) => s.stateId === form.stateId);
    if (st) {
      setSelectedState(st);
    }
  }, [form.stateId, states]);

  useEffect(() => {
    if (!selectedState?.stateId) {
      setCities([]);
      setSelectedLga(null);
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadCities = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const res = await sharedApis.getCities({
          stateId: Number(selectedState.stateId),
          businessCode,
        });
        setCities(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error('Error fetching LGAs:', error);
      }
    };
    void loadCities();
  }, [selectedState, businessCode]);

  useEffect(() => {
    if (!form.lgaId || cities.length === 0) return;
    const lg = cities.find((c) => c.lgaId === form.lgaId);
    if (lg) {
      setSelectedLga(lg);
    }
  }, [cities, form.lgaId]);

  useEffect(() => {
    if (!selectedLga?.lgaId) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadWards = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const res = await sharedApis.getWards({
          lgaId: Number(selectedLga.lgaId),
          businessCode,
        });
        setWards(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    void loadWards();
  }, [selectedLga, businessCode]);

  useEffect(() => {
    const wn = form.wardName.trim().toLowerCase();
    if (wn === '' || wards.length === 0) return;
    const hit = wards.find((w) => w.name.trim().toLowerCase() === wn);
    if (hit) {
      setSelectedWard(hit);
      if (form.wardId !== hit.wardId) {
        patchForm({ wardId: hit.wardId });
      }
    }
  }, [form.wardId, form.wardName, patchForm, wards]);

  useEffect(() => {
    if (!isOpen || !isEditMode || !locationId || !businessCode || locationMetaLoad !== 'ready') return;
    if (editHydratedRef.current) return;
    let cancelled = false;
    const run = async (): Promise<void> => {
      try {
        const res = await getLocationDetails({ businessCode, id: locationId });
        if (cancelled) return;
        if (!res.succeeded) {
          toast.error(res.message || 'Could not load location details');
          editHydratedRef.current = true;
          return;
        }
        const { data: d } = res;
        const moduleIds = d.modules
          .map((m) => resolveLovIdByLabel(m, moduleOptions))
          .filter((x): x is number => x != null);
        const storageCategoryIds = d.storageCategories
          .map((s) => resolveLovIdByLabel(s, storageOptions))
          .filter((x): x is number => x != null);

        let { temperatureControlTypeId } = d;
        if (
          d.hasTemperatureControl &&
          (temperatureControlTypeId == null || temperatureControlTypeId <= 0)
        ) {
          const resolved = resolveLovIdByLabel(
            coalesceTrimmedWarehouseDetailString(d.temperatureControlType),
            temperatureOptions,
          );
          temperatureControlTypeId = resolved ?? 0;
        }
        if (!d.hasTemperatureControl) {
          temperatureControlTypeId = 0;
        }


        const stateId =
          typeof d.stateId === 'number' && d.stateId > 0 ? d.stateId : (initialLocation?.stateId ?? 0);
        const lgaId =
          typeof d.lgaId === 'number' && d.lgaId > 0 ? d.lgaId : (initialLocation?.lgaId ?? 0);

        let addressLine = coalesceTrimmedWarehouseDetailString(d.address);
        if (addressLine === '') {
          addressLine = initialLocation
            ? coalesceTrimmedWarehouseDetailString(initialLocation.address)
            : '';
        }

        setLatStr(String(d.latitude));
        setLongStr(String(d.longitude));
        setCapacityInput(String(d.capacity));

        patchForm({
          locationName: d.locationName,
          locationStatus: resolveWarehouseLocationStatusForForm(
            coalesceTrimmedWarehouseDetailString(d.locationStatus),
          ),
          locationTypeId: d.locationTypeId,
          ownerShipType: coalesceTrimmedWarehouseDetailString(d.ownerShip),
          moduleIds,
          stateId,
          lgaId,
          wardId:
            typeof d.wardId === 'number' && Number.isFinite(d.wardId) && d.wardId > 0
              ? d.wardId
              : 0,
          wardName: d.ward?.trim() ?? '',
          addressLine,
          latitude: Number.isFinite(d.latitude) ? d.latitude : 0,
          longitude: Number.isFinite(d.longitude) ? d.longitude : 0,
          storageCategoryIds,
          capacity: d.capacity,
          capacityType:
            coalesceTrimmedWarehouseDetailString(d.capacityType) !== ''
              ? coalesceTrimmedWarehouseDetailString(d.capacityType)
              : 'MT',
          hasTemperatureControl: d.hasTemperatureControl,
          temperatureControlTypeId,
          dateOfCommissioning: formatCommissioningDateForWizardInput(d.dateOfCommissioning),
        });
        editHydratedRef.current = true;
        setStep(1);
      } catch (error) {
        console.error('Error loading location details:', error);
        toast.error('Could not load location details');
        editHydratedRef.current = true;
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    businessCode,
    initialLocation,
    isEditMode,
    isOpen,
    locationId,
    locationMetaLoad,
    moduleOptions,
    patchForm,
    setStep,
    storageOptions,
    temperatureOptions,
  ]);

  const toggleModuleId = useCallback(
    (id: number) => {
      patchForm({
        moduleIds: form.moduleIds.includes(id)
          ? form.moduleIds.filter((x) => x !== id)
          : [...form.moduleIds, id],
      });
    },
    [form.moduleIds, patchForm],
  );

  const toggleStorageCategoryId = useCallback(
    (id: number) => {
      patchForm({
        storageCategoryIds: form.storageCategoryIds.includes(id)
          ? form.storageCategoryIds.filter((x) => x !== id)
          : [...form.storageCategoryIds, id],
      });
    },
    [form.storageCategoryIds, patchForm],
  );

  const onSelectState = useCallback(
    (s: States) => {
      setSelectedState(s);
      setStateSearchTerm('');
      setIsStateOpen(false);
      setSelectedLga(null);
      setSelectedWard(null);
      setLgaSearchTerm('');
      setWardSearchTerm('');
      patchForm({ stateId: Number(s.stateId), lgaId: 0, wardId: 0, wardName: '' });
    },
    [patchForm],
  );

  const onSelectLga = useCallback(
    (lga: Cities) => {
      setSelectedLga(lga);
      setLgaSearchTerm('');
      setIsLgaOpen(false);
      setSelectedWard(null);
      setWardSearchTerm('');
      patchForm({ lgaId: Number(lga.lgaId), wardId: 0, wardName: '' });
    },
    [patchForm],
  );

  const onSelectWard = useCallback(
    (w: Wards | null) => {
      setSelectedWard(w);
      setWardSearchTerm('');
      setIsWardOpen(false);
      patchForm({
        wardId: w != null && Number.isFinite(w.wardId) ? w.wardId : 0,
        wardName: w ? w.name.trim() : '',
      });
    },
    [patchForm],
  );

  const handleContinue = (): void => {
    if (step < 1 || step > 5) return;
    const ctx = validationContext();
    if (!validateCreateLocationWizardStep(step, ctx)) return;
    if (step === 3) {
      const lat = Number(latStr);
      const lng = Number(longStr);
      patchForm({ latitude: lat, longitude: lng });
    }
    if (step === 5) {
      const cap = Number(capacityInput.replace(/[^\d.]/g, ''));
      patchForm({ capacity: Number.isFinite(cap) ? cap : 0 });
    }
    setStep((s) => (s + 1) as WizardStep);
  };

  const handleBack = (): void => {
    setStep((s) => (Math.max(1, s - 1) as WizardStep));
  };

  const buildMergedFormForSubmit = useCallback(() => {
    const lat = Number(latStr);
    const lng = Number(longStr);
    const cap = Number(capacityInput.replace(/[^\d.]/g, ''));
    return {
      ...form,
      latitude: Number.isFinite(lat) ? lat : form.latitude,
      longitude: Number.isFinite(lng) ? lng : form.longitude,
      capacity: Number.isFinite(cap) ? cap : form.capacity,
    };
  }, [capacityInput, form, latStr, longStr]);

  const handleSubmit = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }
    if (isEditMode && !locationId) {
      toast.error('Location id is missing');
      return;
    }
    const merged = buildMergedFormForSubmit();
    const ctx: WizardValidationContext = {
      ...validationContext(),
      form: merged,
    };
    for (let s = 1; s <= 5; s += 1) {
      if (!validateCreateLocationWizardStep(s as WizardStep, ctx)) {
        setStep(s as WizardStep);
        return;
      }
    }
    if (!locationTypeOptions.some((t) => t.id === merged.locationTypeId)) {
      toast.error('Selected location type is no longer valid. Choose again.');
      setStep(1);
      return;
    }
    const basePayload = buildCreateLocationPayload(merged);
    const payloadForSubCreate =
      !isEditMode && isSubWarehouseSubmit && parentLocationId != null
        ? { ...basePayload, parentLocationId }
        : basePayload;
    setIsSubmitting(true);
    try {
      let response: { succeeded: boolean; message?: string };
      if (isEditMode) {
        response = isSubWarehouseSubmit
          ? await editSubWarehouse({ businessCode, id: Number(locationId) }, basePayload)
          : await editLocation({ businessCode, id: Number(locationId) }, basePayload);
      } else if (isSubWarehouseSubmit) {
        if (parentLocationId == null) {
          toast.error('Parent warehouse is missing for sub-warehouse creation.');
          setIsSubmitting(false);
          return;
        }
        response = await createSubWarehouse({ businessCode }, payloadForSubCreate);
      } else {
        response = await createLocation({ businessCode }, basePayload);
      }
      if (!response.succeeded) {
        toast.error(
          resolveLocationSubmitErrorMessage(
            isEditMode,
            typeof response.message === 'string' ? response.message : undefined,
          ),
        );
        return;
      }
      toast.success(
        resolveLocationSubmitSuccessMessage(
          isEditMode,
          isWarehouseVariant,
          typeof response.message === 'string' ? response.message : '',
          isSubWarehouseSubmit,
        ),
      );
      onSuccess();
      if (!isEditMode) {
        if (isSubWarehouseSubmit && parentLocationId != null) {
          void navigate(
            `/organization/warehouse/location/${parentLocationId}?detailTab=subwarehouses`,
          );
        } else if (isWarehouseVariant) {
          void navigate('/organization/warehouse?tab=warehouses');
        }
      }
      onClose();
    } catch (error: unknown) {
      const serverMessage =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(
        resolveLocationSubmitErrorMessage(
          isEditMode,
          typeof serverMessage === 'string' ? serverMessage : undefined,
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const locationTypeLabel =
    locationTypeOptions.find((t) => t.id === form.locationTypeId)?.label ?? '';
  const stateLabel = selectedState
    ? selectedState.state
    : (states.find((s) => s.stateId === form.stateId)?.state ?? '');
  const lgaLabel = selectedLga
    ? selectedLga.name
    : (cities.find((c) => c.lgaId === form.lgaId)?.name ?? '');
  const wardLabel = selectedWard ? selectedWard.name : form.wardName;
  const moduleLabelsJoined = moduleOptions
    .filter((o) => form.moduleIds.includes(o.id))
    .map((o) => o.label)
    .join(', ');
  const storageLabelsJoined = storageOptions
    .filter((o) => form.storageCategoryIds.includes(o.id))
    .map((o) => o.label)
    .join(', ');
  const temperatureTypeLabel =
    temperatureOptions.find((o) => o.id === form.temperatureControlTypeId)?.label ?? '';
  const capacityLabel =
    Number.isFinite(form.capacity) && (form.capacity !== 0 || capacityInput.trim() !== '')
      ? `${form.capacity.toLocaleString('en-NG')} ${form.capacityType}`
      : '—';

  const primaryFooterLabel = resolvePrimaryFooterLabel(
    step,
    isEditMode,
    isWarehouseVariant,
    isSubWarehouseSubmit,
  );

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col  pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 text-center px-6">
          <div className="">
            <Add_Warehouse_Icon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
            {resolveDrawerTitle(isEditMode, isWarehouseVariant, isSubWarehouseSubmit)}
          </h2>
          <p className="text-[14px] text-[#686868]">
            {resolveDrawerSubtitle(isEditMode, isWarehouseVariant, isSubWarehouseSubmit)}
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 bg-[#fcfcfc] border-y border-[#EFEFF3]">
          {step === 1 ? (
            <StepBasicInfo
              isWarehouseVariant={isWarehouseVariant}
              isSubWarehouse={isSubWarehouseSubmit}
              parentWarehouseName={parentWarehouseName?.trim() ?? ''}
              requireOwnership={requireOwnership}
              locationName={form.locationName}
              onLocationNameChange={(v) => patchForm({ locationName: v })}
              locationTypeId={form.locationTypeId}
              onLocationTypeIdChange={(id) => patchForm({ locationTypeId: id })}
              locationTypeOptions={locationTypeOptions}
              typesLoading={locationMetaLoad === 'loading'}
              isLocationTypeOpen={isLocationTypeOpen}
              setLocationTypeOpen={setIsLocationTypeOpen}
              ownerShip={form.ownerShipType}
              onOwnerShipChange={(v) => patchForm({ ownerShipType: v })}
              ownershipOptions={WAREHOUSE_OWNERSHIP_OPTIONS}
            />
          ) : null}

          {step === 2 ? (
            <StepModules
              moduleOptions={moduleOptions}
              selectedModuleIds={form.moduleIds}
              onToggleModuleId={toggleModuleId}
            />
          ) : null}

          {step === 3 ? (
            <StepLocationGeo
              states={states}
              cities={cities}
              wards={wards}
              selectedState={selectedState}
              selectedLga={selectedLga}
              selectedWard={selectedWard}
              stateSearchTerm={stateSearchTerm}
              lgaSearchTerm={lgaSearchTerm}
              wardSearchTerm={wardSearchTerm}
              onStateSearchTermChange={(v) => {
                setStateSearchTerm(v);
                setSelectedState(null);
                patchForm({ stateId: 0, lgaId: 0, wardId: 0, wardName: '' });
              }}
              onLgaSearchTermChange={(v) => {
                setLgaSearchTerm(v);
                setSelectedLga(null);
                patchForm({ lgaId: 0, wardId: 0, wardName: '' });
              }}
              onWardSearchTermChange={(v) => {
                setWardSearchTerm(v);
                setSelectedWard(null);
                patchForm({ wardId: 0, wardName: v });
              }}
              onSelectState={onSelectState}
              onSelectLga={onSelectLga}
              onSelectWard={onSelectWard}
              isStateOpen={isStateOpen}
              isLgaOpen={isLgaOpen}
              isWardOpen={isWardOpen}
              onToggleStateOpen={() => setIsStateOpen((o) => !o)}
              onToggleLgaOpen={() => setIsLgaOpen((o) => !o)}
              onToggleWardOpen={() => setIsWardOpen((o) => !o)}
              addressLine={form.addressLine}
              onAddressLineChange={(v) => patchForm({ addressLine: v })}
              latitude={latStr}
              longitude={longStr}
              onLatitudeChange={setLatStr}
              onLongitudeChange={setLongStr}
              filteredStates={filteredStates}
              filteredLgas={filteredLgas}
              filteredWards={filteredWards}
            />
          ) : null}

          {step === 4 ? (
            <StepStorageCategory
              storageOptions={storageOptions}
              selectedStorageCategoryIds={form.storageCategoryIds}
              onToggleStorageCategoryId={toggleStorageCategoryId}
            />
          ) : null}

          {step === 5 ? (
            <StepCapacityOps
              locationStatus={form.locationStatus}
              onLocationStatusChange={(v) => patchForm({ locationStatus: v })}
              isLocationStatusOpen={isLocationStatusOpen}
              setLocationStatusOpen={setIsLocationStatusOpen}
              capacityInput={capacityInput}
              onCapacityInputChange={setCapacityInput}
              capacityType={form.capacityType}
              onCapacityTypeChange={(v) => patchForm({ capacityType: v })}
              hasTemperatureControl={form.hasTemperatureControl}
              onHasTemperatureControlChange={(v) =>
                patchForm({
                  hasTemperatureControl: v,
                  temperatureControlTypeId: v ? form.temperatureControlTypeId : 0,
                })
              }
              temperatureOptions={temperatureOptions}
              temperatureControlTypeId={form.temperatureControlTypeId}
              onTemperatureControlTypeIdChange={(id) => patchForm({ temperatureControlTypeId: id })}
              isTemperatureTypeOpen={isTemperatureTypeOpen}
              setTemperatureTypeOpen={setIsTemperatureTypeOpen}
              dateOfCommissioning={form.dateOfCommissioning}
              onDateOfCommissioningChange={(v) => patchForm({ dateOfCommissioning: v })}
            />
          ) : null}

          {step === 6 ? (
            <StepReview
              isWarehouseVariant={isWarehouseVariant}
              requireOwnership={requireOwnership}
              locationName={form.locationName}
              locationTypeLabel={locationTypeLabel}
              ownerShip={form.ownerShipType}
              moduleLabelsJoined={moduleLabelsJoined}
              stateLabel={stateLabel}
              lgaLabel={lgaLabel}
              wardLabel={wardLabel}
              addressLine={form.addressLine}
              latitude={form.latitude}
              longitude={form.longitude}
              storageLabelsJoined={storageLabelsJoined}
              capacityLabel={capacityLabel}
              locationStatus={form.locationStatus}
              hasTemperatureControl={form.hasTemperatureControl}
              temperatureTypeLabel={temperatureTypeLabel}
              dateOfCommissioning={form.dateOfCommissioning}
              onEditStep={(s) => setStep(s)}
            />
          ) : null}
        </div>

        <div className="flex gap-3  pt-6 px-6">
          {step >= 2 && step <= 5 ? (
            <button
              type="button"
              onClick={handleBack}
              className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
            >
              Go back
            </button>
          ) : null}
          {step === 1 || step === 6 ? (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
            >
              Cancel
            </button>
          ) : null}
          {step === 1 || (step >= 2 && step <= 5) ? (
            <button
              type="button"
              onClick={handleContinue}
              disabled={locationMetaLoad !== 'ready'}
              className="flex-1 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
            >
              Continue
            </button>
          ) : null}
          {step === 6 ? (
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting || locationMetaLoad !== 'ready'}
              className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {primaryFooterLabel}
            </button>
          ) : null}
        </div>
      </div>
    </Drawer>
  );
};

export default CreateOrganizationLocationDrawer;
