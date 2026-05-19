/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, Loader2, Pencil, Search, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Drawer from '@/components/ui/Drawer';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { createAgent, getLocations, getOrganizationRoles } from '@/services/organization';
import type {
  CreateAgentPayload,
  GetLocationsResponse,
  GetOrganizationRolesResponse,
} from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { UserType } from '@/utils/functions/Enums';
import {
  createNinRemoteValidator,
  getNinBvnValidationMessage,
  normalizeNinBvnInput,
  NIN_BVN_DIGIT_LENGTH,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';
import {
  normalizeLocationListRows,
  resolveLocationActiveStatus,
} from '@/utils/organizationWarehouse';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_NUMBER_DIGIT_LENGTH = 11;

type LocationOption = GetLocationsResponse['data'][number];
type OrganizationRoleRow = GetOrganizationRolesResponse['data'][number];

interface AddOrganizationAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
}

const sanitizePhoneNumber = (value: string): string => {
  return value.replace(/\D/g, '').slice(0, PHONE_NUMBER_DIGIT_LENGTH);
};

const isValidPhoneNumber = (value: string): boolean => {
  return value.length === PHONE_NUMBER_DIGIT_LENGTH;
};

const AddOrganizationAgentDrawer = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
}: AddOrganizationAgentDrawerProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roleId, setRoleId] = useState<number | ''>('');
  const [locationId, setLocationId] = useState<number | ''>('');

  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [location, setLocation] = useState('');
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);

  const [locationOptions, setLocationOptions] = useState<LocationOption[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [organizationRoles, setOrganizationRoles] = useState<OrganizationRoleRow[]>([]);
  const [rolesLoading, setRolesLoading] = useState(false);

  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLgaOpen, setIsLgaOpen] = useState(false);
  const [isWardOpen, setIsWardOpen] = useState(false);

  const [editContact, setEditContact] = useState(false);
  const [editAgentMeta, setEditAgentMeta] = useState(false);
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setGender('');
    setDateOfBirth('');
    setEmail('');
    setPhoneNumber('');
    setRoleId('');
    setLocationId('');
    setBvn('');
    setNin('');
    setLocation('');
    setSelectedState(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setCities([]);
    setWards([]);
    setEditContact(false);
    setEditAgentMeta(false);
    setIsGenderOpen(false);
    setIsRoleOpen(false);
    setIsLocationOpen(false);
    setIsStateOpen(false);
    setIsLgaOpen(false);
    setIsWardOpen(false);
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
    const loadRolesAndLocations = async (): Promise<void> => {
      setRolesLoading(true);
      setLocationsLoading(true);
      try {
        const [rolesResponse, locationsResponse] = await Promise.all([
          getOrganizationRoles({ businessCode }),
          getLocations({ businessCode }),
        ]);
        if (!rolesResponse.succeeded) {
          toast.error(rolesResponse.message || 'Could not load roles');
          setOrganizationRoles([]);
        } else {
          const roleRows = Array.isArray(rolesResponse.data) ? rolesResponse.data : [];
          setOrganizationRoles(roleRows);
        }
        if (!locationsResponse.succeeded) {
          toast.error(locationsResponse.message || 'Could not load locations');
          setLocationOptions([]);
        } else {
          const locRows = normalizeLocationListRows(locationsResponse.data);
          setLocationOptions(locRows.filter((row) => resolveLocationActiveStatus(row)));
        }
      } catch (error) {
        console.error('Error fetching roles or locations:', error);
        toast.error('Could not load roles or locations');
        setOrganizationRoles([]);
        setLocationOptions([]);
      } finally {
        setRolesLoading(false);
        setLocationsLoading(false);
      }
    };
    void loadRolesAndLocations();
  }, [isOpen, businessCode]);

  useEffect(() => {
    if (!selectedState?.stateId) {
      setCities([]);
      setSelectedLga(null);
      setSelectedWard(null);
      setWards([]);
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

  useEffect(() => {
    if (!selectedLga?.lgaId) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadWards = async (): Promise<void> => {
      try {
        const response = await sharedApis.getWards(Number(selectedLga.lgaId));
        const data = response.data ?? response;
        setWards(Array.isArray(data) ? data : (data as { data?: Wards[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    void loadWards();
  }, [selectedLga]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase()),
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase()),
  );
  const filteredWards = wards.filter((w) =>
    w.name.toLowerCase().includes(wardSearchTerm.toLowerCase()),
  );

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ').trim();
  const selectedRoleLabel =
    organizationRoles.find((r) => r.id === roleId)?.roleName ?? '';
  const selectedLocationName =
    locationOptions.find((loc) => loc.id === locationId)?.locationName ?? '';

  const validateStep1 = (): boolean => {
    if (!firstName.trim()) {
      toast.error('First name is required');
      return false;
    }
    if (!lastName.trim()) {
      toast.error('Last name is required');
      return false;
    }
    if (!gender) {
      toast.error('Please select gender');
      return false;
    }
    if (!dateOfBirth) {
      toast.error('Date of birth is required');
      return false;
    }
    if (!phoneNumber.trim()) {
      toast.error('Phone number is required');
      return false;
    }
    if (!isValidPhoneNumber(phoneNumber.trim())) {
      toast.error('Phone number must be exactly 11 digits');
      return false;
    }
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      toast.error('Enter a valid email address');
      return false;
    }
    if (!selectedState?.state) {
      toast.error('Please select state');
      return false;
    }
    if (!selectedLga?.name) {
      toast.error('Please select LGA');
      return false;
    }
    if (!selectedWard?.name) {
      toast.error('Please select ward');
      return false;
    }
    if (!location.trim()) {
      toast.error('Community / location is required');
      return false;
    }
    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'required');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!phoneNumber.trim()) {
      toast.error('Phone number is required');
      return false;
    }
    if (!isValidPhoneNumber(phoneNumber.trim())) {
      toast.error('Phone number must be exactly 11 digits');
      return false;
    }
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      toast.error('Enter a valid email address');
      return false;
    }
    if (roleId === '') {
      toast.error('Please select a role');
      return false;
    }
    if (organizationRoles.length > 0 && !organizationRoles.some((r) => r.id === roleId)) {
      toast.error('Selected role is no longer valid. Choose again.');
      return false;
    }
    if (locationId === '') {
      toast.error('Please select a location');
      return false;
    }
    return true;
  };

  const validateNinRemotely = useCallback(async (): Promise<boolean> => {
    const normalizedNin = normalizeNinBvnInput(nin);
    if (!normalizedNin) return false;
    if (verifiedNinValue === normalizedNin) return true;
    setIsNinValidating(true);
    try {
      const validateNin = createNinRemoteValidator(sharedApis.verifyNin);
      const result = await validateNin(nin);
      if (!result.isValid) {
        toast.error(result.message || 'NIN is invalid');
        setVerifiedNinValue(null);
        return false;
      }
      setVerifiedNinValue(normalizedNin);
      return true;
    } catch (_error) {
      toast.error('Unable to validate NIN at this time. Please try again.');
      setVerifiedNinValue(null);
      return false;
    } finally {
      setIsNinValidating(false);
    }
  }, [nin, verifiedNinValue]);

  const handleContinue = (): void => {
    if (!validateStep1()) return;
    setStep(2);
    setEditContact(false);
    setEditAgentMeta(true);
  };


  // handle create agent
  const handleCreateAgent = async (): Promise<void> => {
    if (!validateStep2()) return;
    if (!(await validateNinRemotely())) return;
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }
    const payload: CreateAgentPayload = {
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber.trim(),
      gender,
      dateOfBirth,
      location: location.trim(),
      state: selectedState?.state ?? '',
      lga: selectedLga?.name ?? '',
      ward: selectedWard?.name ?? '',
      bvn: normalizeNinBvnInput(bvn),
      nin: normalizeNinBvnInput(nin),
      roleId: roleId as number,
      locationId: locationId as number,
    };

    setIsSubmitting(true);
    try {
      const response = await createAgent(
        { businessCode, userType: UserType.AGENT },
        payload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to create agent');
        return;
      }
      toast.success(
        'Agent successfully created. The agent can now manage inputs and oversee hub activities.',
        { duration: 5000 },
      );
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof message === 'string' ? message : 'Failed to create agent');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col px-6 pb-8">
        {step === 1 && (
          <>
            <div className="mb-4 flex flex-col items-center gap-2 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-[12px] border-2 border-[#059669]/35 bg-[#ecfdf5]">
                <UserRound className="h-8 w-8 text-[#059669]" strokeWidth={1.5} />
              </div>
              <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Add New Agent</h2>
              <p className="text-[14px] text-[#686868]">
                Add a new agent and assign them to a distribution location.
              </p>
            </div>

            <div className="mb-4 flex justify-center">
              <span className="rounded-full bg-[#f1f1f3] px-4 py-1.5 text-[12px] font-medium text-[#686868]">
                Step 1 of 2
              </span>
            </div>

            <h3 className="mb-1 text-[16px] font-medium text-[#1e1e1e]">Agent identity details</h3>
            <p className="mb-4 text-[13px] text-[#686868]">
              Provide the agent&apos;s personal and identification information. This is required for
              verification and eligibility.
            </p>

            <div className="flex-1 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">First name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Last name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                    placeholder="Enter last name"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Middle name</label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                  placeholder="Enter middle name"
                />
              </div>

              <div className="relative">
                <label className="mb-1 block text-[13px] text-[#686868]">Gender</label>
                <button
                  type="button"
                  onClick={() => setIsGenderOpen((o) => !o)}
                  className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
                >
                  <span className={gender ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                    {gender || 'Select'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-[#686868]" />
                </button>
                {isGenderOpen && (
                  <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                    {GENDER_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setGender(opt);
                          setIsGenderOpen(false);
                        }}
                        className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Date of birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                />
              </div>

              <p className="text-[13px] font-medium text-[#1e1e1e]">Contact & verification</p>
              <p className="text-[12px] text-[#686868]">
                Required for account creation and compliance.
              </p>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Phone number</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
                  placeholder="08012345678"
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] text-[#686868]">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                  placeholder="name@example.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">BVN</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={NIN_BVN_DIGIT_LENGTH}
                    value={bvn}
                    onChange={(e) => setBvn(sanitizeNinBvnDigits(e.target.value))}
                    className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                    placeholder={`Up to ${NIN_BVN_DIGIT_LENGTH} digits`}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">NIN</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={NIN_BVN_DIGIT_LENGTH}
                    value={nin}
                    onChange={(e) => {
                      setNin(sanitizeNinBvnDigits(e.target.value));
                      setVerifiedNinValue(null);
                    }}
                    onBlur={() => {
                      void validateNinRemotely();
                    }}
                    className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                    placeholder={`Up to ${NIN_BVN_DIGIT_LENGTH} digits`}
                  />
                  {isNinValidating && <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>}
                </div>
              </div>

              <div className="relative">
                <label className="mb-1 block text-[13px] text-[#686868]">State</label>
                <div
                  className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
                  onClick={() => setIsStateOpen((o) => !o)}
                >
                  <Search className="h-4 w-4 shrink-0 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search states..."
                    value={stateSearchTerm || (selectedState?.state ?? '')}
                    onChange={(e) => {
                      setStateSearchTerm(e.target.value);
                      setSelectedState(null);
                    }}
                    onFocus={() => setIsStateOpen(true)}
                    className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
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
                    placeholder="Search LGA..."
                    value={lgaSearchTerm || (selectedLga?.name ?? '')}
                    onChange={(e) => {
                      setLgaSearchTerm(e.target.value);
                      setSelectedLga(null);
                    }}
                    onFocus={() => setIsLgaOpen(true)}
                    className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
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

              <div className="relative">
                <label className="mb-1 block text-[13px] text-[#686868]">Ward</label>
                <div
                  className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
                  onClick={() => setIsWardOpen((o) => !o)}
                >
                  <Search className="h-4 w-4 shrink-0 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search ward..."
                    value={wardSearchTerm || (selectedWard?.name ?? '')}
                    onChange={(e) => {
                      setWardSearchTerm(e.target.value);
                      setSelectedWard(null);
                    }}
                    onFocus={() => setIsWardOpen(true)}
                    className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
                  />
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
                </div>
                {isWardOpen && (
                  <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                    {filteredWards.map((w) => (
                      <button
                        key={w.wardId}
                        type="button"
                        onClick={() => {
                          setSelectedWard(w);
                          setWardSearchTerm('');
                          setIsWardOpen(false);
                        }}
                        className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                      >
                        {w.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]">Community / location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                  placeholder="Enter location"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[16px] border border-[#E4E4E6] py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinue}
                className="flex-1 rounded-[16px] bg-[#059669] py-2.5 text-[14px] font-medium text-white hover:bg-[#047857]"
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="mb-1 text-[20px] font-semibold text-[#1e1e1e]">Confirm Agent Details</h2>
            <p className="mb-2 text-[14px] text-[#686868]">
              Please review the agent&apos;s information carefully before saving.
            </p>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="mb-4 text-left text-[13px] font-medium text-[#059669] hover:underline"
            >
              ← Back to identity details
            </button>

            <div className="flex-1 space-y-4 overflow-y-auto">
              <div className="rounded-[12px] border border-[#e4e4e6] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-[14px] font-medium text-[#686868]">Contact Information</h4>
                  <button
                    type="button"
                    onClick={() => setEditContact((e) => !e)}
                    className="text-[#059669] hover:opacity-80"
                    aria-label="Edit contact"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                {editContact ? (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-[12px] text-[#686868]">Email address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                        placeholder="name@example.com"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-[#686868]">Phone number</label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
                        className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-[13px] text-[#1e1e1e]">
                    <p>
                      <span className="text-[#686868]">Email address: </span>
                      {email.trim() || '—'}
                    </p>
                    <p>
                      <span className="text-[#686868]">Phone number: </span>
                      {phoneNumber || '—'}
                    </p>
                  </div>
                )}
              </div>

              <div className="relative rounded-[12px] border border-[#e4e4e6] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-[14px] font-medium text-[#686868]">Agent details</h4>
                  <button
                    type="button"
                    onClick={() => {
                      setEditAgentMeta((e) => !e);
                    }}
                    className="text-[#059669] hover:opacity-80"
                    aria-label="Edit agent details"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <p className="mb-3 text-[13px] text-[#1e1e1e]">
                  <span className="text-[#686868]">Full name: </span>
                  {fullName || '—'}
                </p>
                {editAgentMeta ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <label className="mb-1 block text-[12px] text-[#686868]">Assigned role</label>
                      <button
                        type="button"
                        disabled={rolesLoading}
                        onClick={() => setIsRoleOpen((o) => !o)}
                        className="flex w-full items-center justify-between rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-left text-[13px] disabled:opacity-50"
                      >
                        <span className={selectedRoleLabel ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {rolesLoading ? 'Loading...' : selectedRoleLabel || 'Select'}
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      {isRoleOpen && !rolesLoading && (
                        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                          {organizationRoles.length === 0 && (
                            <p className="px-4 py-3 text-[13px] text-[#686868]">No roles available</p>
                          )}
                          {organizationRoles.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                setRoleId(r.id);
                                setIsRoleOpen(false);
                              }}
                              className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                            >
                              {r.roleName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="relative">
                      <label className="mb-1 block text-[12px] text-[#686868]">Assigned location</label>
                      <button
                        type="button"
                        disabled={locationsLoading}
                        onClick={() => setIsLocationOpen((o) => !o)}
                        className="flex w-full items-center justify-between rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-left text-[13px] disabled:opacity-50"
                      >
                        <span className={selectedLocationName ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {locationsLoading ? 'Loading...' : selectedLocationName || 'Select'}
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      {isLocationOpen && !locationsLoading && (
                        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                          {locationOptions.map((loc) => (
                            <button
                              key={loc.id}
                              type="button"
                              onClick={() => {
                                setLocationId(loc.id);
                                setIsLocationOpen(false);
                              }}
                              className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                            >
                              {loc.locationName}
                              {loc.locationTypeName ? ` — ${loc.locationTypeName}` : ''}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-[13px] text-[#1e1e1e]">
                    <p>
                      <span className="text-[#686868]">Assigned role: </span>
                      {selectedRoleLabel || '—'}
                    </p>
                    <p>
                      <span className="text-[#686868]">Assigned location: </span>
                      {selectedLocationName || '—'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[16px] border border-[#E4E4E6] py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleCreateAgent()}
                disabled={isSubmitting}
                className="flex-1 rounded-[16px] bg-[#059669] py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </span>
                ) : (
                  'Create Agent'
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default AddOrganizationAgentDrawer;
