import { Loader2, Pencil } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Agent_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import {
  AgentDrawerGenderSelect,
  AgentDrawerGeographicFields,
} from '@/features/Organization/AgentsManagement/AgentDrawerAddressFields';
import {
  getAgentEmailValidationError,
  getAgentPhoneValidationError,
  sanitizeAgentPhoneNumber,
} from '@/features/Organization/AgentsManagement/agentDrawerValidation';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { createAgent } from '@/services/organization';
import type { CreateAgentPayload } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { UserType } from '@/utils/functions/Enums';

interface AddOrganizationAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
}

const inputClassName =
  'w-full rounded-[12px] border border-[#E4E4E6] px-4 py-3 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

// Opens the native date picker on year 2000 instead of the current year, since agents
// are typically adults born well before now and the picker otherwise defaults to today.
const DEFAULT_DATE_OF_BIRTH = '2000-01-01';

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
  const [dateOfBirth, setDateOfBirth] = useState(DEFAULT_DATE_OF_BIRTH);
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);

  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLgaOpen, setIsLgaOpen] = useState(false);
  const [isWardOpen, setIsWardOpen] = useState(false);

  const [editContact, setEditContact] = useState(false);
  const [editAgentMeta, setEditAgentMeta] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setGender('');
    setDateOfBirth(DEFAULT_DATE_OF_BIRTH);
    setEmail('');
    setPhoneNumber('');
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
      if (!businessCode) return;
      try {
        const response = await sharedApis.getStates({ businessCode });
        const data = response.data ?? response;
        setStates(Array.isArray(data) ? data : (data as { data?: States[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    void loadStates();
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
      if (!businessCode) return;
      try {
        const response = await sharedApis.getCities({
          stateId: Number(selectedState.stateId),
          businessCode,
        });
        const data = response.data ?? response;
        setCities(Array.isArray(data) ? data : (data as { data?: Cities[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching LGAs:', error);
      }
    };
    void loadCities();
  }, [selectedState, businessCode]);

  useEffect(() => {
    if (!selectedLga?.lgaId) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadWards = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response = await sharedApis.getWards({
          lgaId: Number(selectedLga.lgaId),
          businessCode,
        });
        const data = response.data ?? response;
        setWards(Array.isArray(data) ? data : (data as { data?: Wards[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    void loadWards();
  }, [selectedLga, businessCode]);

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ').trim();

  const geographicFieldProps = {
    states,
    cities,
    wards,
    selectedState,
    selectedLga,
    selectedWard,
    onSelectState: (state: States) => {
      setSelectedState(state);
      setStateSearchTerm('');
      setIsStateOpen(false);
    },
    onSelectLga: (lga: Cities) => {
      setSelectedLga(lga);
      setLgaSearchTerm('');
      setIsLgaOpen(false);
    },
    onSelectWard: (ward: Wards) => {
      setSelectedWard(ward);
      setWardSearchTerm('');
      setIsWardOpen(false);
    },
    stateSearchTerm,
    lgaSearchTerm,
    wardSearchTerm,
    onStateSearchTermChange: (value: string) => {
      setStateSearchTerm(value);
      setSelectedState(null);
    },
    onLgaSearchTermChange: (value: string) => {
      setLgaSearchTerm(value);
      setSelectedLga(null);
    },
    onWardSearchTermChange: (value: string) => {
      setWardSearchTerm(value);
      setSelectedWard(null);
    },
    isStateOpen,
    isLgaOpen,
    isWardOpen,
    onStateOpenChange: setIsStateOpen,
    onLgaOpenChange: setIsLgaOpen,
    onWardOpenChange: setIsWardOpen,
  };

  const validateContactFields = (): boolean => {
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
    return true;
  };

  const validateGeographicFields = (requireWard: boolean): boolean => {
    if (!selectedState?.state) {
      toast.error('Please select state');
      return false;
    }
    if (!selectedLga?.name) {
      toast.error('Please select LGA');
      return false;
    }
    if (requireWard && !selectedWard?.name) {
      toast.error('Please select ward');
      return false;
    }
    return true;
  };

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
    if (!validateContactFields()) return false;
    return validateGeographicFields(true);
  };

  const validateStep2 = (): boolean => {
    if (!validateContactFields()) return false;
    return validateGeographicFields(false);
  };

  const handleContinue = (): void => {
    if (!validateStep1()) return;
    setStep(2);
    setEditContact(false);
    setEditAgentMeta(false);
  };

  const handleSubmit = async (): Promise<void> => {
    if (!validateStep2()) return;
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateAgentPayload = {
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim(),
        gender,
        dateOfBirth,
        location: '',
        state: selectedState?.state ?? '',
        lga: selectedLga?.name ?? '',
        ward: selectedWard?.name ?? '',
        bvn: '',
        nin: '',
        roleId: 0,
        locationId: 0,
      };

      const emailTrimmed = email.trim();
      if (emailTrimmed !== '') {
        payload.email = emailTrimmed;
      }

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
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Add New Agent</h2>
          <p className="text-[14px] text-[#686868]">
            Add a new agent and assign them to a distribution location.
          </p>
        </div>

        {step === 1 && (
          <>
            <div className="flex flex-col gap-2 border border-[#E4E4E6] bg-[#fcfcfc] p-4 px-6">
              <div className="mb-2 flex justify-start">
                <span className="rounded-full border border-[#E4E4E6] bg-white px-4 py-1.5 text-[13px] font-medium text-[#686868]">
                  Step 1 of 2
                </span>
              </div>
              <h3 className="mb-1 text-[16px] font-medium text-[#1e1e1e]">Agent identity details</h3>
              <p className="mb-4 text-[13px] text-[#686868]">
                Provide the agent&apos;s personal and identification information. This is required for
                verification and eligibility.
              </p>

              <div className="flex-1 space-y-4 overflow-y-auto">
                <p className="text-[13px] font-medium text-[#1e1e1e]">Personal Details</p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">First name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={inputClassName}
                      placeholder="Enter first name"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">Last name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={inputClassName}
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
                    className={inputClassName}
                    placeholder="Enter middle name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <AgentDrawerGenderSelect
                    gender={gender}
                    onGenderChange={setGender}
                    isGenderOpen={isGenderOpen}
                    onGenderOpenChange={setIsGenderOpen}
                  />
                  <div>
                    <label className="mb-1 block text-[13px] text-[#686868]">Date of birth</label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Phone number</label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(sanitizeAgentPhoneNumber(e.target.value))}
                    placeholder="Enter phone number"
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClassName}
                    placeholder="Enter email address"
                  />
                </div>

                <p className="text-[13px] font-medium text-[#1e1e1e]">Agent Location</p>
                <AgentDrawerGeographicFields {...geographicFieldProps} showWard />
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
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-[12px] text-[#686868]">Email address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                        placeholder="Enter email address"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] text-[#686868]">Phone number</label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(sanitizeAgentPhoneNumber(e.target.value))}
                        className="w-full rounded-[10px] border border-[#E4E4E6] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#059669]"
                        placeholder="Enter phone number"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">Email address</span>
                      <span className="font-medium text-[#1e1e1e]">{email.trim() || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">Phone number</span>
                      <span className="font-medium text-[#1e1e1e]">{phoneNumber || '—'}</span>
                    </div>
                  </div>
                )}

                <div className="my-4 border-t border-[#e4e4e6]" />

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

                {editAgentMeta ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">Full name</span>
                      <span className="font-medium text-[#1e1e1e]">{fullName || '—'}</span>
                    </div>
                    <AgentDrawerGeographicFields {...geographicFieldProps} showWard={false} />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">Full name</span>
                      <span className="font-medium text-[#1e1e1e]">{fullName || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">State</span>
                      <span className="font-medium text-[#1e1e1e]">{selectedState?.state ?? '—'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#686868]">LGA</span>
                      <span className="font-medium text-[#1e1e1e]">{selectedLga?.name ?? '—'}</span>
                    </div>
                  </div>
                )}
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
