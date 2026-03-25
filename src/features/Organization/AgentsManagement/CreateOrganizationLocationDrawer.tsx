/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, HousePlus, Loader2, Pencil, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import Drawer from '@/components/ui/Drawer';
import { Cities, States } from '@/services/admin/agents/types';
import { createLocation, getLocationTypes } from '@/services/organization';
import type { CreateLocationPayload, GetLocationTypesResponse } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';

type LocationTypeRow = GetLocationTypesResponse['data'][number];

interface LocationTypeOption {
  id: number;
  name: string;
}

const CAPACITY_TYPE_OPTIONS = ['Bags', 'Kg', 'Tonnes', 'Units'] as const;

const mapLocationTypesToOptions = (rows: LocationTypeRow[]): LocationTypeOption[] =>
  rows.map((row) => ({ id: row.id, name: row.type }));

interface CreateOrganizationLocationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
}

const CreateOrganizationLocationDrawer = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
}: CreateOrganizationLocationDrawerProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [capacityInput, setCapacityInput] = useState('');
  const [capacityType, setCapacityType] = useState<string>(CAPACITY_TYPE_OPTIONS[3]);
  const [locationTypeId, setLocationTypeId] = useState<number | ''>('');

  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);

  const [locationTypeOptions, setLocationTypeOptions] = useState<LocationTypeOption[]>([]);
  const [typesLoading, setTypesLoading] = useState(false);

  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLgaOpen, setIsLgaOpen] = useState(false);
  const [isLocationTypeOpen, setIsLocationTypeOpen] = useState(false);
  const [isCapacityTypeOpen, setIsCapacityTypeOpen] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setLocationName('');
    setAddress('');
    setCapacityInput('');
    setCapacityType(CAPACITY_TYPE_OPTIONS[3]);
    setLocationTypeId('');
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setSelectedState(null);
    setSelectedLga(null);
    setCities([]);
    setIsStateOpen(false);
    setIsLgaOpen(false);
    setIsLocationTypeOpen(false);
    setIsCapacityTypeOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) resetForm();
  }, [isOpen, resetForm]);

  useEffect(() => {
    if (!isOpen) return;
    const loadStates = async (): Promise<void> => {
      try {
        const response = await sharedApis.getStates();
        const data = response.data ?? response;
        setStates(Array.isArray(data) ? data : (data as { data?: States[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    void loadStates();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !businessCode) return;
    const loadTypes = async (): Promise<void> => {
      setTypesLoading(true);
      try {
        const response = await getLocationTypes({ businessCode });
        if (!response.succeeded) {
          toast.error(response.message || 'Could not load location types');
          setLocationTypeOptions([]);
          return;
        }
        const rows = Array.isArray(response.data) ? response.data : [];
        setLocationTypeOptions(mapLocationTypesToOptions(rows));
      } catch (error) {
        console.error('Error fetching location types:', error);
        toast.error('Could not load location types');
        setLocationTypeOptions([]);
      } finally {
        setTypesLoading(false);
      }
    };
    void loadTypes();
  }, [isOpen, businessCode]);

  useEffect(() => {
    if (!selectedState?.stateId) {
      setCities([]);
      setSelectedLga(null);
      return;
    }
    const loadCities = async (): Promise<void> => {
      try {
        const response = await sharedApis.getCities(Number(selectedState.stateId));
        const data = response.data ?? response;
        setCities(Array.isArray(data) ? data : (data as { data?: Cities[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching LGAs:', error);
      }
    };
    void loadCities();
  }, [selectedState]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase()),
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase()),
  );

  const selectedLocationTypeLabel = useMemo(() => {
    if (locationTypeId === '') return '';
    return locationTypeOptions.find((t) => t.id === locationTypeId)?.name ?? '';
  }, [locationTypeId, locationTypeOptions]);

  const parsedCapacity = useMemo((): number | null => {
    const trimmed = capacityInput.trim();
    if (!trimmed) return 0;
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.floor(n);
  }, [capacityInput]);

  const capacityReviewLabel = useMemo((): string => {
    if (parsedCapacity === null) return '—';
    if (parsedCapacity === 0 && !capacityInput.trim()) return 'N/A';
    return `${parsedCapacity.toLocaleString('en-NG')} ${capacityType}`;
  }, [capacityInput, capacityType, parsedCapacity]);

  const validateStep1 = (): boolean => {
    if (!locationName.trim()) {
      toast.error('Location name is required');
      return false;
    }
    if (!selectedState?.stateId) {
      toast.error('Please select state');
      return false;
    }
    if (!selectedLga?.lgaId) {
      toast.error('Please select LGA');
      return false;
    }
    if (!address.trim()) {
      toast.error('Address is required');
      return false;
    }
    if (parsedCapacity === null) {
      toast.error('Capacity must be a valid non-negative number');
      return false;
    }
    if (locationTypeId === '') {
      toast.error('Please select location type');
      return false;
    }
    if (!locationTypeOptions.some((t) => t.id === locationTypeId)) {
      toast.error('Selected location type is no longer valid. Choose again.');
      return false;
    }
    if (!capacityType) {
      toast.error('Please select capacity type');
      return false;
    }
    return true;
  };

  const handleContinue = (): void => {
    if (!validateStep1()) return;
    setStep(2);
  };

  const handleCreate = async (): Promise<void> => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }
    const payload: CreateLocationPayload = {
      locationName: locationName.trim(),
      locationTypeId: locationTypeId as number,
      stateId: Number(selectedState?.stateId),
      lgaId: Number(selectedLga?.lgaId),
      address: address.trim(),
      capacity: parsedCapacity ?? 0,
      capacityType,
    };

    setIsSubmitting(true);
    try {
      const response = await createLocation({ businessCode }, payload);
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to create location');
        return;
      }
      toast.success(response.message || 'Location created successfully.');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof message === 'string' ? message : 'Failed to create location');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sectionCardClass =
    'rounded-[14px] border border-[#e4e4e6] bg-[#fafafa] p-4 space-y-3';

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col px-6 pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border-2 border-[#059669]/35 bg-[#ecfdf5]">
            <HousePlus className="h-8 w-8 text-[#059669]" strokeWidth={1.5} />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Create Location</h2>
          <p className="text-[14px] text-[#686868]">
            Set up a hub where inputs will be stored and distributed.
          </p>
        </div>

        {step === 1 && (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto">
              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Location Name</label>
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Enter name"
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <label className="mb-1 block text-[13px] text-[#686868]">State</label>
                  <div
                    className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
                    onClick={() => setIsStateOpen((o) => !o)}
                  >
                    <Search className="h-4 w-4 shrink-0 text-[#686868]" />
                    <input
                      type="text"
                      placeholder="Select"
                      value={stateSearchTerm || (selectedState?.state ?? '')}
                      onChange={(e) => {
                        setStateSearchTerm(e.target.value);
                        setSelectedState(null);
                      }}
                      onFocus={() => setIsStateOpen(true)}
                      className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#989898]"
                    />
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
                  </div>
                  {isStateOpen && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                      {filteredStates.map((s) => (
                        <button
                          key={s.stateId}
                          type="button"
                          onClick={() => {
                            setSelectedState(s);
                            setStateSearchTerm('');
                            setIsStateOpen(false);
                          }}
                          className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                        >
                          {s.state}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="mb-1 block text-[13px] text-[#686868]">LGA</label>
                  <div
                    className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
                    onClick={() => setIsLgaOpen((o) => !o)}
                  >
                    <Search className="h-4 w-4 shrink-0 text-[#686868]" />
                    <input
                      type="text"
                      placeholder="Select"
                      value={lgaSearchTerm || (selectedLga?.name ?? '')}
                      onChange={(e) => {
                        setLgaSearchTerm(e.target.value);
                        setSelectedLga(null);
                      }}
                      onFocus={() => setIsLgaOpen(true)}
                      className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#989898]"
                    />
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
                  </div>
                  {isLgaOpen && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                      {filteredLgas.map((c) => (
                        <button
                          key={c.lgaId}
                          type="button"
                          onClick={() => {
                            setSelectedLga(c);
                            setLgaSearchTerm('');
                            setIsLgaOpen(false);
                          }}
                          className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter address"
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Capacity</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={capacityInput}
                  onChange={(e) => setCapacityInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter capacity (optional)"
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                />
              </div>

              <div className="relative">
                <label className="mb-1 block text-[13px] text-[#686868]">Capacity type</label>
                <button
                  type="button"
                  onClick={() => setIsCapacityTypeOpen((o) => !o)}
                  className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
                >
                  <span className="text-[#1e1e1e]">{capacityType}</span>
                  <ChevronDown className="h-4 w-4 text-[#686868]" />
                </button>
                {isCapacityTypeOpen && (
                  <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                    {CAPACITY_TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setCapacityType(opt);
                          setIsCapacityTypeOpen(false);
                        }}
                        className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="mb-1 block text-[13px] text-[#686868]">Location Type</label>
                <button
                  type="button"
                  disabled={typesLoading}
                  onClick={() => setIsLocationTypeOpen((o) => !o)}
                  className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px] disabled:opacity-60"
                >
                  <span className={selectedLocationTypeLabel ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                    {typesLoading ? 'Loading…' : selectedLocationTypeLabel || 'Select'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-[#686868]" />
                </button>
                {isLocationTypeOpen && !typesLoading && (
                  <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                    {locationTypeOptions.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setLocationTypeId(t.id);
                          setIsLocationTypeOpen(false);
                        }}
                        className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex gap-3 border-t border-[#e4e4e6] pt-6">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinue}
                className="flex-1 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto">
              <div className={sectionCardClass}>
                <div className="flex items-center justify-between">
                  <p className="text-[14px] font-semibold text-[#1e1e1e]">Distribution Information</p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#059669]"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                </div>
                <div className="space-y-2 text-[14px]">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">Name</span>
                    <span className="text-right font-medium text-[#1e1e1e]">{locationName.trim()}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">Capacity</span>
                    <span className="text-right font-medium text-[#1e1e1e]">{capacityReviewLabel}</span>
                  </div>
                </div>
              </div>

              <div className={sectionCardClass}>
                <div className="flex items-center justify-between">
                  <p className="text-[14px] font-semibold text-[#1e1e1e]">Location Details</p>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#059669]"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                </div>
                <div className="space-y-2 text-[14px]">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">State</span>
                    <span className="text-right font-medium text-[#1e1e1e]">
                      {selectedState?.state ?? '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">LGA</span>
                    <span className="text-right font-medium text-[#1e1e1e]">
                      {selectedLga?.name ?? '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">Address</span>
                    <span className="text-right font-medium text-[#1e1e1e]">{address.trim()}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#686868]">Location type</span>
                    <span className="text-right font-medium text-[#1e1e1e]">
                      {selectedLocationTypeLabel || '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3 border-t border-[#e4e4e6] pt-6">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreate()}
                disabled={isSubmitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create Location
              </button>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default CreateOrganizationLocationDrawer;
