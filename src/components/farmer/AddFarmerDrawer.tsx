import { ChevronDown, Search, Pencil } from 'lucide-react';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Drawer_Farmer_Icon } from '@/assets/images';
import Drawer from '@/components/ui/Drawer';
import {
  PHONE_NUMBER_DIGIT_LENGTH,
  sanitizePhoneNumber,
  validatePhoneNumber,
} from '@/helperFunction/utils';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import cooperativeApis from '@/services/admin/cooperatives/cooperativeApis';
import { Cooperatives, CooperativesResponse } from '@/services/admin/cooperatives/types';
import { assignFarmerToMembership } from '@/services/agent';
import { authApis } from '@/services/auth/authApis';
import { createMembershipFarmer } from '@/services/membership';
import { CreateMembershipFarmerPayload } from '@/services/membership/type';
import { sharedApis } from '@/services/shared';
import { valueChainData } from '@/services/shared/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import {
  createNinRemoteValidator,
  getNinBvnValidationMessage,
  normalizeNinBvnInput,
  NIN_BVN_DIGIT_LENGTH,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';

interface AddFarmerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** When set (e.g. from membership dashboard), farmer is assigned to this membership and cooperative step is skipped */
  membershipId?: string;
}

const AddFarmerDrawer = ({ isOpen, onClose, membershipId }: AddFarmerDrawerProps) => {
  const businessCode = useSelector(selectBusinessCode);
  const currentUser = useSelector(selectUser);
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Step 1: Identity details
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [nin, setNin] = useState('');
  const [bvn, setBvn] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [createdUserId, setCreatedUserId] = useState<string>('');
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState(false);

  // Step 2: Location and farming details
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [farmerCategory, setFarmerCategory] = useState('');
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);

  // Step 3: Cooperative
  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [cooperativeId, setCooperativeId] = useState<number | null>(null);
  const [isCoopDropdownOpen, setIsCoopDropdownOpen] = useState(false);
  const [coopSearchTerm, setCoopSearchTerm] = useState('');

  // Reset form when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setEmail('');
      setPhoneNumber('');
      setNin('');
      setBvn('');
      setFirstName('');
      setLastName('');
      setMiddleName('');
      setCreatedUserId('');
      setSelectedState(null);
      setSelectedLga(null);
      setSelectedWard(null);
      setFarmerCategory('');
      setCooperativeId(null);
      setCities([]);
      setWards([]);
    }
  }, [isOpen]);

  // Fetch states on mount
  useEffect(() => {
    const getStates = async () => {
      if (!businessCode) return;
      try {
        const response = await sharedApis.getStates({ businessCode });
        setStates(response.data);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    if (isOpen) {
      void getStates();
    }
  }, [isOpen, businessCode]);

  // Fetch cities when state is selected
  useEffect(() => {
    const getCities = async () => {
      if (selectedState?.stateId && businessCode) {
        try {
          const response = await sharedApis.getCities({
            stateId: Number(selectedState.stateId),
            businessCode,
          });
          setCities(response.data);
        } catch (error) {
          console.error('Error fetching cities:', error);
        }
      }
    };
    void getCities();
  }, [selectedState, businessCode]);

  // Fetch wards when LGA is selected
  useEffect(() => {
    const getWards = async () => {
      if (selectedLga?.lgaId && businessCode) {
        try {
          const response = await sharedApis.getWards({
            lgaId: Number(selectedLga.lgaId),
            businessCode,
          });
          setWards(response.data);
        } catch (error) {
          console.error('Error fetching wards:', error);
        }
      }
    };
    void getWards();
  }, [selectedLga, businessCode]);

  // Fetch cooperatives (skip when membershipId is set - we assign to that membership instead)
  useEffect(() => {
    if (membershipId) return;
    const fetchCooperatives = async () => {
      try {
        const response = await cooperativeApis.getCooperatives({ businessCode: businessCode ?? '' }) as CooperativesResponse;
        if (Array.isArray(response.data)) {
          setCooperatives(response.data);
        }
      } catch (error) {
        console.error('Error fetching cooperatives:', error);
      }
    };
    if (isOpen && step >= 3) {
      void fetchCooperatives();
    }
  }, [isOpen, step, businessCode, membershipId]);

  // Filter functions — API rows can have null names at runtime
  const filteredStates = states.filter((state) => {
    const label = typeof state.state === 'string' ? state.state : '';
    return label.toLowerCase().includes(stateSearchTerm.toLowerCase());
  });
  const filteredLgas = cities.filter((lga) => {
    const label = typeof lga.name === 'string' ? lga.name : '';
    return label.toLowerCase().includes(lgaSearchTerm.toLowerCase());
  });
  const filteredWards = wards.filter((ward) => {
    const label = typeof ward.name === 'string' ? ward.name : '';
    return label.toLowerCase().includes(wardSearchTerm.toLowerCase());
  });
  const filteredCooperatives = cooperatives.filter((coop) => {
    const label = typeof coop.name === 'string' ? coop.name : '';
    return label.toLowerCase().includes(coopSearchTerm.toLowerCase());
  });

  const validateNinRemotely = async (): Promise<boolean> => {
    const normalizedNin = normalizeNinBvnInput(nin);
    if (!normalizedNin) return true;
    if (verifiedNinValue === normalizedNin) return true;
    setIsNinValidating(true);
    try {
      const validateNin = createNinRemoteValidator((p) =>
        sharedApis.verifyNin({ ...p, businessCode: businessCode ?? '' }),
      );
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
  };

  /**
   * Validates phone for the current add-farmer context.
   *
   * @param required - When true, empty phone is rejected; otherwise empty is allowed
   * @returns Error message, or null when valid
   */
  const getPhoneNumberValidationError = (required: boolean): string | null => {
    const normalizedPhone = sanitizePhoneNumber(phoneNumber);
    if (!normalizedPhone) {
      return required ? 'Please provide phone number' : null;
    }
    if (!validatePhoneNumber(normalizedPhone)) {
      return 'Phone number must be exactly 11 digits';
    }
    return null;
  };

  // Step 1: Create Account
  const handleCreateAccount = async () => {
    if (!businessCode) {
      toast.error('Business code not found');
      return;
    }

    if (!email && !phoneNumber) {
      toast.error('Please provide either email or phone number');
      return;
    }
    const phoneError = getPhoneNumberValidationError(false);
    if (phoneError) {
      toast.error(phoneError);
      return;
    }
    if (!firstName || !lastName) {
      toast.error('Please provide first name and last name');
      return;
    }

    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return;
    }
    if (!(await validateNinRemotely())) return;

    try {
      setIsLoading(true);
      const params = {
        userType: 'Farmer',
        businessCode,
      };

      const payload: { email?: string; phoneNumber?: string } = {};
      if (email) payload.email = email;
      if (phoneNumber) payload.phoneNumber = sanitizePhoneNumber(phoneNumber);

      const response = await authApis.CreateAccount(params, payload);
      const userId = response.data.id;
      if (userId) {
        setCreatedUserId(userId);
        setStep(2);
        toast.success('Account created successfully');
      } else {
        toast.error('Failed to create account');
      }
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Account creation failed'));
    } finally {
      setIsLoading(false);
    }
  };

  // Step 4: Create Profile
  const handleCreateProfile = async () => {
    if (!businessCode) {
      toast.error('Business code not found');
      return;
    }

    if (!createdUserId) {
      toast.error('User ID not found. Please start over.');
      return;
    }

    if (!selectedState || !selectedLga || !selectedWard) {
      toast.error('Please complete location details');
      return;
    }

    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return;
    }
    if (!(await validateNinRemotely())) return;

    try {
      setIsLoading(true);
      const params = {
        userType: 'Farmer',
        userId: createdUserId,
        businessCode,
      };

      const fullName = [firstName, lastName].filter(Boolean).join(' ');

      const payload = {
        onboardedByUserId: currentUser?.id ?? '',
        id: createdUserId,
        phoneNumber: sanitizePhoneNumber(phoneNumber) || '',
        email: email || '',
        createdOn: new Date().toISOString(),
        createdBy: createdUserId,
        dateModified: new Date().toISOString(),
        modifiedBy: createdUserId,
        firstName: firstName || '',
        fullName: fullName.trim() || '',
        middleName: '',
        lastName: lastName || '',
        location: selectedWard.name,
        state: selectedState.state,
        lga: selectedLga.name,
        ward: selectedWard.name,
        gender: '',
        dateOfBirth: '',
        bvn: normalizeNinBvnInput(bvn) || '',
        nin: normalizeNinBvnInput(nin) || '',
        farmerCategory: farmerCategory || '',
        yearsInAgric: 0,
        highestLevelOfEducation: '',
        valueChainDto: [
          {
            valueChainType: '',
            items: ['', ''] as [string, string],
          },
          {
            valueChainType: '',
            items: ['', ''] as [string, string],
          },
        ] as [
            {
              valueChainType: string;
              items: [string, string];
            },
            {
              valueChainType: string;
              items: [string, string];
            },
          ],
      };

      await authApis.CreateProfile(params, payload);

      if (membershipId && businessCode && createdUserId) {
        try {
          const numericId = Number(createdUserId);
          if (!Number.isNaN(numericId)) {
            await assignFarmerToMembership({
              businessCode,
              cooperativeIds: [membershipId],
              Id: numericId,
            });
          }
        } catch (assignErr) {
          console.error('Error assigning farmer to membership:', assignErr);
          toast.error('Farmer created but could not link to membership. You can link them from the farmer list.');
        }
      }

      toast.success('Farmer added successfully');
      onClose();
    } catch (error: unknown) {
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage ?? 'Failed to add farmer');
    } finally {
      setIsLoading(false);
    }
  };

  // Membership POV: create farmer via membership endpoint (no CreateAccount)
  const handleCreateMembershipFarmer = async () => {
    if (!businessCode || !selectedState || !selectedLga || !selectedWard) {
      toast.error('Please complete location details');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('Please provide first name and last name');
      return;
    }
    const phoneError = getPhoneNumberValidationError(true);
    if (phoneError) {
      toast.error(phoneError);
      return;
    }
    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return;
    }
    if (!(await validateNinRemotely())) return;
    const payload: CreateMembershipFarmerPayload = {
      bvn: normalizeNinBvnInput(bvn) || '',
      nin: normalizeNinBvnInput(nin) || '',
      phoneNumber: sanitizePhoneNumber(phoneNumber),
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      gender: '',
      dateOfBirth: '',
      location: selectedWard.name || '',
      state: selectedState.state || '',
      lga: selectedLga.name || '',
      ward: selectedWard.name || '',
      farmerCategory: farmerCategory || '',
      highestLevelOfEducation: '',
      yearsInAgric: 0,
      valueChainDto: [],
    };
    try {
      setIsLoading(true);
      await createMembershipFarmer(
        { businessCode, userType: 'Farmer' },
        payload
      );
      toast.success('Farmer added successfully');
      onClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message ?? 'Failed to add farmer');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (membershipId) {
        const phoneError = getPhoneNumberValidationError(true);
        if (phoneError) {
          toast.error(phoneError);
          return;
        }
        if (!firstName.trim() || !lastName.trim()) {
          toast.error('Please provide first name and last name');
          return;
        }
        const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
        if (ninBvnError) {
          toast.error(ninBvnError);
          return;
        }
        setStep(2);
      } else {
        void handleCreateAccount();
      }
    } else if (step === 2) {
      if (!selectedState || !selectedLga || !selectedWard) {
        toast.error('Please complete all location fields');
        return;
      }
      setStep(membershipId ? 4 : 3);
    } else if (step === 3) {
      setStep(4);
    } else if (step === 4) {
      if (membershipId) {
        void handleCreateMembershipFarmer();
      } else {
        void handleCreateProfile();
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      if (step === 4 && membershipId) {
        setStep(2);
      } else {
        setStep(step - 1);
      }
    }
  };

  const handleEditSection = (sectionStep: number) => {
    setStep(sectionStep);
  };

  // Render Step 1
  const renderStep1 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Farmer identity details
        </h2>
        <p className="text-[#686868] text-[13px]">
          Provide the farmer&apos;s personal details. NIN and BVN are optional; if provided they must be valid.
        </p>
      </div>

      <div className="space-y-4 ">
        <div className="border-b border-[#e4e4e6] pb-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">Identity Verification</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">NIN (optional)</label>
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
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter NIN number"
              />
              {isNinValidating && <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>}
            </div>
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">BVN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={NIN_BVN_DIGIT_LENGTH}
                value={bvn}
                onChange={(e) => setBvn(sanitizeNinBvnDigits(e.target.value))}
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter BVN number"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">Personal Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">First name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter first name"
                required
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">Last name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter last name"
                required
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">Contact Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter email address"
              />
            </div>
            <div>
              <label className="block text-[13px] text-[#686868] mb-1">Phone number</label>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
                className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter 11-digit phone number"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Render Step 2
  const renderStep2 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Location and farming details
        </h2>
        <p className="text-[#686868] text-[13px]">
          Tell us where the farmer operates and their farming background.
        </p>
      </div>

      <div className="space-y-6">
        <div className="border-b border-[#e4e4e6] pb-4">
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">Location</h3>
          <div className="grid grid-cols-3 gap-4">
            {/* State */}
            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">State</label>
              <div
                className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
                onClick={() => {
                  setIsStateDropdownOpen(!isStateDropdownOpen);
                  setIsLgaDropdownOpen(false);
                  setIsWardDropdownOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsStateDropdownOpen(!isStateDropdownOpen);
                    setIsLgaDropdownOpen(false);
                    setIsWardDropdownOpen(false);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Select state"
              >
                <span className={`text-[13px] ${selectedState ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                  {selectedState?.state ?? 'Select'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isStateDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                    <div className="relative">
                      <input
                        type="text"
                        value={stateSearchTerm}
                        onChange={(e) => setStateSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        placeholder="Search states..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                    </div>
                  </div>
                  {filteredStates.map((state) => (
                    <div
                      key={state.stateId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => {
                        setSelectedState(state);
                        setSelectedLga(null);
                        setSelectedWard(null);
                        setCities([]);
                        setWards([]);
                        setIsStateDropdownOpen(false);
                        setStateSearchTerm('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedState(state);
                          setSelectedLga(null);
                          setSelectedWard(null);
                          setCities([]);
                          setWards([]);
                          setIsStateDropdownOpen(false);
                          setStateSearchTerm('');
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${state.state}`}
                    >
                      {state.state}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* LGA */}
            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">LGA</label>
              <div
                className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white disabled:opacity-50"
                onClick={() => {
                  if (selectedState) {
                    setIsLgaDropdownOpen(!isLgaDropdownOpen);
                    setIsStateDropdownOpen(false);
                    setIsWardDropdownOpen(false);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && selectedState) {
                    e.preventDefault();
                    setIsLgaDropdownOpen(!isLgaDropdownOpen);
                    setIsStateDropdownOpen(false);
                    setIsWardDropdownOpen(false);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Select LGA"
                aria-disabled={!selectedState}
              >
                <span className={`text-[13px] ${selectedLga ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                  {selectedLga?.name ?? 'Select'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isLgaDropdownOpen && selectedState && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                    <div className="relative">
                      <input
                        type="text"
                        value={lgaSearchTerm}
                        onChange={(e) => setLgaSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        placeholder="Search LGAs..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                    </div>
                  </div>
                  {filteredLgas.map((lga) => (
                    <div
                      key={lga.lgaId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => {
                        setSelectedLga(lga);
                        setSelectedWard(null);
                        setWards([]);
                        setIsLgaDropdownOpen(false);
                        setLgaSearchTerm('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLga(lga);
                          setSelectedWard(null);
                          setWards([]);
                          setIsLgaDropdownOpen(false);
                          setLgaSearchTerm('');
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${lga.name}`}
                    >
                      {lga.name}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ward */}
            <div className="relative">
              <label className="block text-[13px] text-[#686868] mb-1">Ward</label>
              <div
                className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white disabled:opacity-50"
                onClick={() => {
                  if (selectedLga) {
                    setIsWardDropdownOpen(!isWardDropdownOpen);
                    setIsStateDropdownOpen(false);
                    setIsLgaDropdownOpen(false);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && selectedLga) {
                    e.preventDefault();
                    setIsWardDropdownOpen(!isWardDropdownOpen);
                    setIsStateDropdownOpen(false);
                    setIsLgaDropdownOpen(false);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Select ward"
                aria-disabled={!selectedLga}
              >
                <span className={`text-[13px] ${selectedWard ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                  {selectedWard?.name ?? 'Select'}
                </span>
                <ChevronDown className="w-4 h-4 text-[#686868]" />
              </div>
              {isWardDropdownOpen && selectedLga && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                  <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                    <div className="relative">
                      <input
                        type="text"
                        value={wardSearchTerm}
                        onChange={(e) => setWardSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                        placeholder="Search wards..."
                      />
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                    </div>
                  </div>
                  {filteredWards.map((ward) => (
                    <div
                      key={ward.wardId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => {
                        setSelectedWard(ward);
                        setIsWardDropdownOpen(false);
                        setWardSearchTerm('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedWard(ward);
                          setIsWardDropdownOpen(false);
                          setWardSearchTerm('');
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${ward.name}`}
                    >
                      {ward.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[#1e1e1e] text-[14px] font-medium mb-3">Farming Profile</h3>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Farmer category</label>
            <select
              value={farmerCategory}
              onChange={(e) => setFarmerCategory(e.target.value)}
              className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669] bg-white"
            >
              <option value="">Select</option>
              {valueChainData.map((cat) => (
                <option key={cat.FarmerCategory} value={cat.FarmerCategory}>
                  {cat.FarmerCategory}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );

  // Render Step 3
  const renderStep3 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
          Assign cooperative (Optional)
        </h2>
        <p className="text-[#686868] text-[13px]">
          You can link this farmer to a cooperative now to make them eligible for grants, or skip and do it later.
        </p>
      </div>

      <div>
        <label className="block text-[13px] text-[#686868] mb-1">Select cooperative</label>
        <div className="relative">
          <div
            className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
            onClick={() => {
              setIsCoopDropdownOpen(!isCoopDropdownOpen);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsCoopDropdownOpen(!isCoopDropdownOpen);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Select cooperative"
          >
            <span className={`text-[13px] ${cooperativeId ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
              {cooperatives.find((c) => c.id === cooperativeId)?.name ?? 'Select'}
            </span>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </div>
          {isCoopDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                <div className="relative">
                  <input
                    type="text"
                    value={coopSearchTerm}
                    onChange={(e) => setCoopSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                    placeholder="Search cooperatives..."
                  />
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                </div>
              </div>
              {filteredCooperatives.map((coop) => (
                <div
                  key={coop.id}
                  className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                  onClick={() => {
                    setCooperativeId(coop.id);
                    setIsCoopDropdownOpen(false);
                    setCoopSearchTerm('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setCooperativeId(coop.id);
                      setIsCoopDropdownOpen(false);
                      setCoopSearchTerm('');
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${typeof coop.name === 'string' ? coop.name : 'cooperative'}`}
                >
                  {typeof coop.name === 'string' ? coop.name : 'Unnamed cooperative'}
                </div>
              ))}
              {filteredCooperatives.length === 0 && (
                <div className="px-3 py-2 text-[#686868] text-[13px]">No cooperative found</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Render Step 4
  const renderStep4 = () => {
    const selectedCooperative = cooperativeId ? cooperatives.find((c) => c.id === cooperativeId) : undefined;

    return (
      <div className="px-6 py-4">
        <div className="mb-6">
          <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
            Review & Confirmation
          </h2>
          <p className="text-[#686868] text-[13px]">
            Please review the farmer&apos;s information carefully before saving.
          </p>
        </div>

        <div className="space-y-4">
          {/* Contact Information */}
          <div className="border border-[#e4e4e6] rounded-[12px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#1e1e1e] text-[14px] font-semibold">Contact Information</h3>
              <button
                onClick={() => handleEditSection(1)}
                className="text-[#059669] hover:text-[#047857] transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">Email address:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{email || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Personal & Identity */}
          <div className="border border-[#e4e4e6] rounded-[12px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#1e1e1e] text-[14px] font-semibold">Personal & Identity</h3>
              <button
                onClick={() => handleEditSection(1)}
                className="text-[#059669] hover:text-[#047857] transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">Full name:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">
                  {[firstName, lastName].filter(Boolean).join(' ') || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">Phone number:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{phoneNumber || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">BVN:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{bvn || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">NIN:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{nin || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="border border-[#e4e4e6] rounded-[12px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[#1e1e1e] text-[14px] font-semibold">Location</h3>
              <button
                onClick={() => handleEditSection(2)}
                className="text-[#059669] hover:text-[#047857] transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">State:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{selectedState?.state ?? 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">LGA:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{selectedLga?.name ?? 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">Location:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{selectedWard?.name ?? 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Cooperative (if selected) or membership link */}
          {membershipId && (
            <div className="border border-[#e4e4e6] rounded-[12px] p-4">
              <h3 className="text-[#1e1e1e] text-[14px] font-semibold mb-2">Membership</h3>
              <p className="text-[#686868] text-[13px]">This farmer will be linked to your membership.</p>
            </div>
          )}

          {!membershipId && selectedCooperative && (
            <div className="border border-[#e4e4e6] rounded-[12px] p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[#1e1e1e] text-[14px] font-semibold">Cooperative</h3>
                <button
                  onClick={() => handleEditSection(3)}
                  className="text-[#059669] hover:text-[#047857] transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686868] text-[13px]">Cooperative:</span>
                <span className="text-[#1e1e1e] text-[13px] font-medium">{selectedCooperative.name}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-6 pt-4 pb-6 border-b border-[#e4e4e6]">
          <div className="flex items-center justify-center mb-4">
            <div className="">
              <img src={Drawer_Farmer_Icon} alt="Drawer Farmer Icon" className="" />
            </div>
          </div>
          <h1 className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">Add Farmer</h1>
          <p className="text-[#686868] text-[13px] text-center">
            Enter the farmer&apos;s details to register them on the platform.
          </p>

        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="bg-[#fcfcfc]">
            <div className=" px-6 pt-4">
              <span className="px-[12px] py-[6px] bg-[#ffffff] text-[#686868] text-[13px] h-[16px] border border-[#E5E5E5] rounded-full">
                Step {step} of 4
              </span>
            </div>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </div>
        </div>
        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between gap-4 bg-[#ffffff]">
          <button
            onClick={step === 1 ? onClose : handleBack}
            className="px-4 py-2 w-full justify-center border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
            disabled={isLoading}
          >
            {step === 1 ? 'Cancel' : 'Go back'}
          </button>
          <button
            onClick={handleNext}
            disabled={isLoading}
            className="px-4 py-2 w-full justify-center bg-[#059669] rounded-[12px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading...
              </>
            )}
            {!isLoading && step === 4 && 'Add farmer'}
            {!isLoading && step !== 4 && 'Continue'}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default AddFarmerDrawer;
