/* eslint-disable no-nested-ternary */


import { ChevronDown, Loader2, Pencil, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Agent_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import AgentDrawerAddressFields from '@/features/Organization/AgentsManagement/AgentDrawerAddressFields';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { createAgent, editAgent, getLocations, getOrganizationRoles } from '@/services/organization';
import type {
  CreateAgentPayload,
  EditAgentPayload,
  GetLocationsResponse,
  GetOrganizationRolesResponse,
} from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { formatDateOfBirthForEditApi, namesMatchIgnoreCase } from '@/utils/agentName';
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_NUMBER_DIGIT_LENGTH = 11;

type LocationOption = GetLocationsResponse['data'][number];
type OrganizationRoleRow = GetOrganizationRolesResponse['data'][number];

export type OrganizationAgentDrawerMode = 'add' | 'edit';

export interface InitialAgentValues {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  email?: string | null;
  phoneNumber?: string;
  stateName?: string;
  lgaName?: string;
  wardName?: string;
  assignedRoleName?: string;
  assignedLocationName?: string;
}

interface AddOrganizationAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
  mode?: OrganizationAgentDrawerMode;
  agentUserId?: string;
  initialValues?: InitialAgentValues;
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
  mode = 'add',
  agentUserId,
  initialValues,
}: AddOrganizationAgentDrawerProps) => {
  const isEditMode = mode === 'edit';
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
    if (!isOpen || !isEditMode || initialValues == null) return;
    setFirstName(initialValues.firstName ?? '');
    setMiddleName(initialValues.middleName ?? '');
    setLastName(initialValues.lastName ?? '');
    setEmail(initialValues.email?.trim() ?? '');
    setPhoneNumber(
      initialValues.phoneNumber != null
        ? sanitizePhoneNumber(initialValues.phoneNumber)
        : '',
    );
  }, [isOpen, isEditMode, initialValues]);

  useEffect(() => {
    if (!isOpen || !isEditMode || !initialValues?.stateName?.trim() || states.length === 0) {
      return;
    }
    if (selectedState != null) return;
    const target = initialValues.stateName.trim();
    const match = states.find((s) => namesMatchIgnoreCase(s.state, target));
    if (match) setSelectedState(match);
  }, [isOpen, isEditMode, initialValues, states, selectedState]);

  useEffect(() => {
    if (!isOpen || !isEditMode || !initialValues?.lgaName?.trim() || cities.length === 0) {
      return;
    }
    if (selectedLga != null) return;
    const target = initialValues.lgaName.trim();
    const match = cities.find((c) => namesMatchIgnoreCase(c.name, target));
    if (match) setSelectedLga(match);
  }, [isOpen, isEditMode, initialValues, cities, selectedLga]);

  useEffect(() => {
    if (!isOpen || !isEditMode || !initialValues?.wardName?.trim() || wards.length === 0) {
      return;
    }
    if (selectedWard != null) return;
    const target = initialValues.wardName.trim();
    const match = wards.find((w) => namesMatchIgnoreCase(w.name, target));
    if (match) setSelectedWard(match);
  }, [isOpen, isEditMode, initialValues, wards, selectedWard]);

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
    if (!isOpen || !businessCode || isEditMode) return;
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
  }, [isOpen, businessCode, isEditMode]);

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

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ').trim();
  const editAssignedRoleName = initialValues?.assignedRoleName?.trim() ?? '';
  const editAssignedLocationName = initialValues?.assignedLocationName?.trim() ?? '';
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
    if (isEditMode) {
      return true;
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


  const handleSubmit = async (): Promise<void> => {
    if (!validateStep2()) return;
    if (!(await validateNinRemotely())) return;
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode) {
        const userId = agentUserId?.trim() ?? '';
        if (userId === '') {
          toast.error('Agent user id is missing.');
          return;
        }
        const editPayload: EditAgentPayload = {
          firstName: firstName.trim(),
          middleName: middleName.trim(),
          lastName: lastName.trim(),
          phoneNumber: phoneNumber.trim(),
          gender,
          dateOfBirth: formatDateOfBirthForEditApi(dateOfBirth),
          location: location.trim(),
          state: selectedState?.state ?? '',
          lga: selectedLga?.name ?? '',
          ward: selectedWard?.name ?? '',
          bvn: normalizeNinBvnInput(bvn),
          nin: normalizeNinBvnInput(nin),
        };
        const emailTrimmed = email.trim();
        if (emailTrimmed !== '') {
          editPayload.email = emailTrimmed;
        }
        const response = await editAgent({ businessCode, userId, userType: UserType.AGENT }, editPayload);
        if (!response.succeeded) {
          toast.error(response.message?.trim() !== '' ? response.message : 'Failed to update agent');
          return;
        }
        toast.success(
          response.message?.trim() !== ''
            ? response.message
            : 'Agent details updated successfully.',
        );
        onSuccess();
        onClose();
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
      toast.error(
        typeof message === 'string'
          ? message
          : isEditMode
            ? 'Failed to update agent'
            : 'Failed to create agent',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center">
            <Add_Agent_Icon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
            {isEditMode ? 'Edit Agent' : 'Add New Agent'}
          </h2>
          <p className="text-[14px] text-[#686868]">
            {isEditMode
              ? 'Update this agent\u2019s personal and contact information.'
              : 'Add a new agent and assign them to a distribution location.'}
          </p>
        </div>



        {step === 1 && (
          <>
            <div className="flex flex-col gap-2 bg-[#fcfcfc]  p-4 px-6 border border-[#E4E4E6]">
              <div className="mb-4 flex justify-start">
                <span className="rounded-full bg-[#ffffff] px-4 py-1.5 text-[12px] font-medium text-[#686868] border border-[#E4E4E6]">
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

                <AgentDrawerAddressFields
                  gender={gender}
                  onGenderChange={setGender}
                  isGenderOpen={isGenderOpen}
                  onGenderOpenChange={setIsGenderOpen}
                  states={states}
                  cities={cities}
                  wards={wards}
                  selectedState={selectedState}
                  selectedLga={selectedLga}
                  selectedWard={selectedWard}
                  onSelectState={(s) => {
                    setSelectedState(s);
                    setStateSearchTerm('');
                    setIsStateOpen(false);
                  }}
                  onSelectLga={(c) => {
                    setSelectedLga(c);
                    setLgaSearchTerm('');
                    setIsLgaOpen(false);
                  }}
                  onSelectWard={(w) => {
                    setSelectedWard(w);
                    setWardSearchTerm('');
                    setIsWardOpen(false);
                  }}
                  stateSearchTerm={stateSearchTerm}
                  lgaSearchTerm={lgaSearchTerm}
                  wardSearchTerm={wardSearchTerm}
                  onStateSearchTermChange={(value) => {
                    setStateSearchTerm(value);
                    setSelectedState(null);
                  }}
                  onLgaSearchTermChange={(value) => {
                    setLgaSearchTerm(value);
                    setSelectedLga(null);
                  }}
                  onWardSearchTermChange={(value) => {
                    setWardSearchTerm(value);
                    setSelectedWard(null);
                  }}
                  isStateOpen={isStateOpen}
                  isLgaOpen={isLgaOpen}
                  isWardOpen={isWardOpen}
                  onStateOpenChange={setIsStateOpen}
                  onLgaOpenChange={setIsLgaOpen}
                  onWardOpenChange={setIsWardOpen}
                />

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
            </div>


            <div className="mt-6 flex gap-3 px-6">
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
            <div className="flex flex-col gap-2 bg-[#fcfcfc]  p-4 px-6 border border-[#E4E4E6]">
              <h2 className="mb-1 text-[20px] font-semibold text-[#1e1e1e]">
                {isEditMode ? 'Confirm Agent Details' : 'Confirm Agent Details'}
              </h2>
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
                    {!isEditMode ? (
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
                    ) : null}
                  </div>
                  <p className="mb-3 text-[13px] text-[#1e1e1e]">
                    <span className="text-[#686868]">Full name: </span>
                    {fullName || '—'}
                  </p>
                  {isEditMode ? (
                    <div className="space-y-2 text-[13px] text-[#1e1e1e]">
                      <p>
                        <span className="text-[#686868]">Assigned role: </span>
                        {editAssignedRoleName || '—'}
                      </p>
                      <p>
                        <span className="text-[#686868]">Assigned location: </span>
                        {editAssignedLocationName || '—'}
                      </p>
                    </div>
                  ) : editAgentMeta ? (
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
            </div>

            <div className="mt-6 flex gap-3 px-6">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[16px] border border-[#E4E4E6] py-2.5 text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                className="flex-1 rounded-[16px] bg-[#059669] py-2.5 text-[14px] font-medium text-white hover:bg-[#047857] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </span>
                ) : isEditMode ? (
                  'Save changes'
                ) : (
                  'Create Agent'
                )}
              </button>
            </div>
          </>
        )}
      </div>


    </Drawer >
  );
};

export default AddOrganizationAgentDrawer;
