import { ChevronDown, Loader2, Mail, Pencil, Phone } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  getAgentEmailValidationError,
  getAgentPhoneValidationError,
  sanitizeAgentPhoneNumber,
} from './agentDrawerValidation';

import { Add_Agent_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import {
  assignAgentLocation,
  assignAgentRole,
  changeAgentLocation,
  editAgent,
  getLocations,
  getOrganizationRoles,
} from '@/services/organization';
import type {
  EditAgentPayload,
  GetAgentDetailsResponse,
  GetLocationsResponse,
  GetOrganizationRolesResponse,
} from '@/services/organization/type';
import { splitAgentDisplayName } from '@/utils/agentName';
import { UserType } from '@/utils/functions/Enums';
import {
  normalizeLocationListRows,
  resolveLocationActiveStatus,
} from '@/utils/organizationWarehouse';

type AgentDetails = GetAgentDetailsResponse['data'];
type LocationOption = GetLocationsResponse['data'][number];
type OrganizationRoleRow = GetOrganizationRolesResponse['data'][number];

interface EditAgentSnapshot {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  roleId: number | '';
  locationId: number | '';
  state: string;
  lga: string;
  ward: string;
  hadLocation: boolean;
}

export interface EditOrganizationAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
  agentUserId: string;
  agentDetails: AgentDetails;
}

/**
 * Builds the initial edit form snapshot from agent detail API data.
 *
 * @param agentDetails - Loaded agent detail record
 * @returns Normalized snapshot for form state and change detection
 */
const buildEditAgentSnapshot = (agentDetails: AgentDetails): EditAgentSnapshot => {
  const split = splitAgentDisplayName(agentDetails.name ?? '');
  return {
    firstName: split.firstName ?? '',
    middleName: split.middleName ?? '',
    lastName: split.lastName ?? '',
    email: agentDetails.email?.trim() ?? '',
    phoneNumber: sanitizeAgentPhoneNumber(agentDetails.phoneNumber ?? ''),
    roleId: agentDetails.roles[0]?.roleId ?? '',
    locationId: agentDetails.locations[0]?.locationId ?? '',
    state: agentDetails.state ?? '',
    lga: agentDetails.lga ?? '',
    ward: agentDetails.ward ?? '',
    hadLocation: (agentDetails.locations?.length ?? 0) > 0,
  };
};

const EditOrganizationAgentDrawer = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
  agentUserId,
  agentDetails,
}: EditOrganizationAgentDrawerProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<EditAgentSnapshot | null>(null);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roleId, setRoleId] = useState<number | ''>('');
  const [locationId, setLocationId] = useState<number | ''>('');

  const [locationOptions, setLocationOptions] = useState<LocationOption[]>([]);
  const [organizationRoles, setOrganizationRoles] = useState<OrganizationRoleRow[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(false);

  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [editContact, setEditContact] = useState(false);
  const [editAgentMeta, setEditAgentMeta] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setEditContact(false);
    setEditAgentMeta(false);
    setIsLocationOpen(false);
    setIsRoleOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      return;
    }

    const snapshot = buildEditAgentSnapshot(agentDetails);
    setInitialSnapshot(snapshot);
    setFirstName(snapshot.firstName);
    setMiddleName(snapshot.middleName);
    setLastName(snapshot.lastName);
    setEmail(snapshot.email);
    setPhoneNumber(snapshot.phoneNumber);
    setRoleId(snapshot.roleId);
    setLocationId(snapshot.locationId);
    setStep(1);
    setEditContact(false);
    setEditAgentMeta(false);
  }, [isOpen, agentDetails, resetForm]);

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
          setOrganizationRoles(Array.isArray(rolesResponse.data) ? rolesResponse.data : []);
        }

        if (!locationsResponse.succeeded) {
          toast.error(locationsResponse.message || 'Could not load locations');
          setLocationOptions([]);
        } else {
          const locRows = normalizeLocationListRows(locationsResponse.data);
          setLocationOptions(locRows.filter((row) => resolveLocationActiveStatus(row)));
        }
      } catch (error) {
        console.error('Error fetching roles or locations for edit agent drawer', error);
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

  const fullName = useMemo(
    () => [firstName, middleName, lastName].filter(Boolean).join(' ').trim(),
    [firstName, middleName, lastName],
  );

  const selectedRoleLabel = organizationRoles.find((role) => role.id === roleId)?.roleName ?? '';
  const selectedLocationName =
    locationOptions.find((location) => location.id === locationId)?.locationName ?? '';

  const validateStep1 = (): boolean => {
    if (!firstName.trim()) {
      toast.error('First name is required');
      return false;
    }
    if (!lastName.trim()) {
      toast.error('Last name is required');
      return false;
    }

    const phoneError = getAgentPhoneValidationError(phoneNumber);
    if (phoneError != null) {
      toast.error(phoneError);
      return false;
    }

    const emailError = getAgentEmailValidationError(email);
    if (emailError != null) {
      toast.error(emailError);
      return false;
    }

    if (locationId === '') {
      toast.error('Please select a location');
      return false;
    }

    if (roleId === '') {
      toast.error('Please select a role');
      return false;
    }

    return true;
  };

  const validateStep2 = (): boolean => {
    const phoneError = getAgentPhoneValidationError(phoneNumber);
    if (phoneError != null) {
      toast.error(phoneError);
      return false;
    }

    const emailError = getAgentEmailValidationError(email);
    if (emailError != null) {
      toast.error(emailError);
      return false;
    }

    if (locationId === '') {
      toast.error('Please select a location');
      return false;
    }

    if (roleId === '') {
      toast.error('Please select a role');
      return false;
    }

    return true;
  };

  const handleContinue = (): void => {
    if (!validateStep1()) return;
    setIsRoleOpen(false);
    setIsLocationOpen(false);
    setStep(2);
    setEditContact(false);
    setEditAgentMeta(false);
  };

  const hasProfileChanges = (snapshot: EditAgentSnapshot): boolean => {
    return (
      firstName.trim() !== snapshot.firstName.trim() ||
      lastName.trim() !== snapshot.lastName.trim() ||
      email.trim() !== snapshot.email.trim() ||
      phoneNumber.trim() !== snapshot.phoneNumber.trim()
    );
  };

  const handleSubmit = async (): Promise<void> => {
    if (!validateStep2()) return;
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }
    if (initialSnapshot == null) {
      toast.error('Agent details are not loaded');
      return;
    }

    const userId = agentUserId.trim();
    if (userId === '') {
      toast.error('Agent user id is missing');
      return;
    }

    setIsSubmitting(true);
    try {
      if (hasProfileChanges(initialSnapshot)) {
        const editPayload: EditAgentPayload = {
          firstName: firstName.trim(),
          middleName: middleName.trim(),
          lastName: lastName.trim(),
          phoneNumber: phoneNumber.trim(),
          gender: '',
          dateOfBirth: '',
          location: '',
          state: initialSnapshot.state,
          lga: initialSnapshot.lga,
          ward: initialSnapshot.ward,
          bvn: '',
          nin: '',
        };

        const emailTrimmed = email.trim();
        if (emailTrimmed !== '') {
          editPayload.email = emailTrimmed;
        }

        const editResponse = await editAgent(
          { businessCode, userId, userType: UserType.AGENT },
          editPayload,
        );
        if (!editResponse.succeeded) {
          toast.error(editResponse.message?.trim() || 'Failed to update agent');
          return;
        }
      }

      if (roleId !== '' && roleId !== initialSnapshot.roleId) {
        const roleResponse = await assignAgentRole(
          { businessCode, userId },
          { roleId: roleId },
        );
        if (!roleResponse.succeeded) {
          toast.error(roleResponse.message?.trim() || 'Failed to update agent role');
          return;
        }
      }

      if (locationId !== '' && locationId !== initialSnapshot.locationId) {
        const locationResponse = initialSnapshot.hadLocation
          ? await changeAgentLocation(
            { businessCode, userId },
            { locationId: locationId, isPrimary: true },
          )
          : await assignAgentLocation(
            { businessCode, id: String(locationId) },
            { agentUserId: userId, isPrimary: true },
          );

        if (!locationResponse.succeeded) {
          toast.error(locationResponse.message?.trim() || 'Failed to update agent location');
          return;
        }
      }

      toast.success('Agent details updated successfully.');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Failed to update agent', error);
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof message === 'string' ? message : 'Failed to update agent');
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
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Edit Agent</h2>
          <p className="text-[14px] text-[#686868]">
            Update this agent&apos;s personal and contact information.
          </p>
        </div>

        {step === 1 && (
          <>
            <div className="flex flex-col gap-4 border border-[#E4E4E6] bg-[#fcfcfc] p-4 px-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                      placeholder="Enter first name"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">Last name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                      placeholder="Enter last name"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Email Address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded-[12px] border border-[#E4E4E6] py-2.5 pl-10 pr-3 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                      placeholder="Enter email address"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Phone Number</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(event) =>
                        setPhoneNumber(sanitizeAgentPhoneNumber(event.target.value))}
                      className="w-full rounded-[12px] border border-[#E4E4E6] py-2.5 pl-10 pr-3 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                      placeholder="Enter phone number"
                    />
                  </div>
                </div>

                <div className="relative">
                  <label className="mb-1 block text-[13px] text-[#686868]">Assigned Location</label>
                  <button
                    type="button"
                    disabled={locationsLoading}
                    onClick={() => {
                      setIsRoleOpen(false);
                      setIsLocationOpen((open) => !open);
                    }}
                    className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px] disabled:opacity-50"
                  >
                    <span className={selectedLocationName ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                      {locationsLoading ? 'Loading...' : selectedLocationName || 'Select'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#686868]" />
                  </button>
                  {isLocationOpen && !locationsLoading && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                      {locationOptions.length === 0 && (
                        <p className="px-4 py-3 text-[13px] text-[#686868]">No locations available</p>
                      )}
                      {locationOptions.map((location) => (
                        <button
                          key={location.id}
                          type="button"
                          onClick={() => {
                            setLocationId(location.id);
                            setIsLocationOpen(false);
                          }}
                          className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                        >
                          {location.locationName}
                          {location.locationTypeName ? ` — ${location.locationTypeName}` : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="mb-1 block text-[13px] text-[#686868]">Assigned Role</label>
                  <button
                    type="button"
                    disabled={rolesLoading}
                    onClick={() => {
                      setIsLocationOpen(false);
                      setIsRoleOpen((open) => !open);
                    }}
                    className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px] disabled:opacity-50"
                  >
                    <span className={selectedRoleLabel ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                      {rolesLoading ? 'Loading...' : selectedRoleLabel || 'Select'}
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#686868]" />
                  </button>
                  {isRoleOpen && !rolesLoading && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                      {organizationRoles.length === 0 && (
                        <p className="px-4 py-3 text-[13px] text-[#686868]">No roles available</p>
                      )}
                      {organizationRoles.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => {
                            setRoleId(role.id);
                            setIsRoleOpen(false);
                          }}
                          className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                        >
                          {role.roleName}
                        </button>
                      ))}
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
            <div className="flex flex-col gap-2 border border-[#E4E4E6] bg-[#fcfcfc] p-4 px-6">
              <h2 className="mb-1 text-[20px] font-semibold text-[#1e1e1e]">Confirm Agent Details</h2>
              <p className="mb-4 text-[14px] text-[#686868]">
                Please review the agent&apos;s information carefully before saving.
              </p>

              <div className="space-y-4">
                <div className="rounded-[12px] border border-[#e4e4e6] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-[14px] font-medium text-[#686868]">Contact Information</h4>
                    <button
                      type="button"
                      onClick={() => setEditContact((current) => !current)}
                      className="text-[#059669] hover:opacity-80"
                      aria-label="Edit contact information"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                  {editContact ? (
                    <div>
                      <label className="mb-1 block text-[12px] text-[#686868]">Email address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                        placeholder="Enter email address"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">Email address</span>
                      <span className="font-medium text-[#1e1e1e]">{email.trim() || '—'}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-[12px] border border-[#e4e4e6] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-[14px] font-medium text-[#686868]">Agent Details</h4>
                    <button
                      type="button"
                      onClick={() => setEditAgentMeta((current) => !current)}
                      className="text-[#059669] hover:opacity-80"
                      aria-label="Edit agent details"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mb-3 flex items-center justify-between text-[13px]">
                    <span className="text-[#686868]">Full name</span>
                    <span className="font-medium text-[#1e1e1e]">{fullName || '—'}</span>
                  </div>

                  {editAgentMeta ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <label className="mb-1 block text-[12px] text-[#686868]">Assigned role</label>
                        <button
                          type="button"
                          disabled={rolesLoading}
                          onClick={() => setIsRoleOpen((open) => !open)}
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
                            {organizationRoles.map((role) => (
                              <button
                                key={role.id}
                                type="button"
                                onClick={() => {
                                  setRoleId(role.id);
                                  setIsRoleOpen(false);
                                }}
                                className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                              >
                                {role.roleName}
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
                          onClick={() => setIsLocationOpen((open) => !open)}
                          className="flex w-full items-center justify-between rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-left text-[13px] disabled:opacity-50"
                        >
                          <span className={selectedLocationName ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                            {locationsLoading ? 'Loading...' : selectedLocationName || 'Select'}
                          </span>
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        {isLocationOpen && !locationsLoading && (
                          <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                            {locationOptions.map((location) => (
                              <button
                                key={location.id}
                                type="button"
                                onClick={() => {
                                  setLocationId(location.id);
                                  setIsLocationOpen(false);
                                }}
                                className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                              >
                                {location.locationName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-[#686868]">Assigned role</span>
                        <span className="font-medium text-[#1e1e1e]">{selectedRoleLabel || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-[#686868]">Assigned location</span>
                        <span className="font-medium text-[#1e1e1e]">{selectedLocationName || '—'}</span>
                      </div>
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
                ) : (
                  'Save changes'
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default EditOrganizationAgentDrawer;
