import { ChevronDown, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Drawer_Farmer_Icon } from '@/assets/images';
import { AddFarmerIdentityStep } from '@/components/farmer/AddFarmerIdentityStep';
import { AddFarmerLocationStep } from '@/components/farmer/AddFarmerLocationStep';
import { AddFarmerReviewStep } from '@/components/farmer/AddFarmerReviewStep';
import Drawer from '@/components/ui/Drawer';
import { sanitizePhoneNumber } from '@/helperFunction/utils';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import cooperativeApis from '@/services/admin/cooperatives/cooperativeApis';
import { Cooperatives, CooperativesResponse } from '@/services/admin/cooperatives/types';
import { authApis } from '@/services/auth/authApis';
import { createMembershipFarmer } from '@/services/membership';
import { CreateMembershipFarmerPayload } from '@/services/membership/type';
import { sharedApis } from '@/services/shared';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import {
  getNinBvnValidationMessage,
  normalizeNinBvnInput,
} from '@/utils/ninBvn';
import { getPhoneNumberValidationMessage } from '@/utils/phoneNumber';

interface AddFarmerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Membership POV: single-call create; backend infers membership from auth */
  membershipId?: string;
  /**
   * Agent → membership detail: skip coop picker and pass these ids on
   * create-profile as `cooperativeIds`.
   */
  agentCooperativeIds?: (string | number)[];
  /** Display name for Assigned Membership on review (agent-coop mode) */
  assignedMembershipName?: string;
}

const emptyValueChainDto = [
  { valueChainType: '', items: ['', ''] as [string, string] },
  { valueChainType: '', items: ['', ''] as [string, string] },
] as [
  { valueChainType: string; items: [string, string] },
  { valueChainType: string; items: [string, string] },
];

const AddFarmerDrawer = ({
  isOpen,
  onClose,
  membershipId,
  agentCooperativeIds,
  assignedMembershipName,
}: AddFarmerDrawerProps) => {
  const businessCode = useSelector(selectBusinessCode);
  const currentUser = useSelector(selectUser);
  const isAgentCoopMode = (agentCooperativeIds?.length ?? 0) > 0;
  const skipsCooperativeStep = Boolean(membershipId) || isAgentCoopMode;
  const showExtendedFields = isAgentCoopMode;

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [nin, setNin] = useState('');
  const [bvn, setBvn] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [createdUserId, setCreatedUserId] = useState<string>('');

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [farmerCategory, setFarmerCategory] = useState('');
  const [highestLevelOfEducation, setHighestLevelOfEducation] = useState('');
  const [yearsInAgric, setYearsInAgric] = useState(0);
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);

  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [cooperativeId, setCooperativeId] = useState<number | null>(null);
  const [isCoopDropdownOpen, setIsCoopDropdownOpen] = useState(false);
  const [coopSearchTerm, setCoopSearchTerm] = useState('');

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
      setGender('');
      setDateOfBirth('');
      setCreatedUserId('');
      setSelectedState(null);
      setSelectedLga(null);
      setSelectedWard(null);
      setFarmerCategory('');
      setHighestLevelOfEducation('');
      setYearsInAgric(0);
      setCooperativeId(null);
      setCities([]);
      setWards([]);
    }
  }, [isOpen]);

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

  useEffect(() => {
    if (skipsCooperativeStep) return;
    const fetchCooperatives = async () => {
      try {
        const response = (await cooperativeApis.getCooperatives({
          businessCode: businessCode ?? '',
        })) as CooperativesResponse;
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
  }, [isOpen, step, businessCode, skipsCooperativeStep]);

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

  /**
   * Validates phone for the current add-farmer context.
   *
   * @param required - When true, empty phone is rejected
   * @returns Error message, or null when valid
   */
  const getPhoneNumberValidationError = (required: boolean): string | null =>
    getPhoneNumberValidationMessage(phoneNumber, required ? 'required' : 'optional');

  const validateStep1Fields = (requirePhone: boolean): boolean => {
    if (requirePhone) {
      const phoneError = getPhoneNumberValidationError(true);
      if (phoneError) {
        toast.error(phoneError);
        return false;
      }
    } else if (!email && !phoneNumber) {
      toast.error('Please provide either email or phone number');
      return false;
    } else {
      const phoneError = getPhoneNumberValidationError(false);
      if (phoneError) {
        toast.error(phoneError);
        return false;
      }
    }
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('Please provide first name and last name');
      return false;
    }
    if (showExtendedFields && (!gender || !dateOfBirth)) {
      toast.error('Please provide gender and date of birth');
      return false;
    }
    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return false;
    }
    return true;
  };

  const validateStep2Fields = (): boolean => {
    if (!selectedState || !selectedLga || !selectedWard) {
      toast.error('Please complete all location fields');
      return false;
    }
    if (showExtendedFields) {
      if (!farmerCategory || !highestLevelOfEducation || !yearsInAgric) {
        toast.error('Please complete your farming profile');
        return false;
      }
    }
    return true;
  };

  const handleCreateAccount = async (): Promise<string | null> => {
    if (!businessCode) {
      toast.error('Business code not found');
      return null;
    }
    const params = { userType: 'Farmer', businessCode };
    const payload: { email?: string; phoneNumber?: string } = {};
    if (email) payload.email = email;
    if (phoneNumber) payload.phoneNumber = sanitizePhoneNumber(phoneNumber);

    const response = await authApis.CreateAccount(params, payload);
    const userId = response.data.id;
    if (!userId) {
      toast.error('Failed to create account');
      return null;
    }
    setCreatedUserId(userId);
    return userId;
  };

  /**
   * Builds create-profile params, including cooperativeIds for agent-coop
   * or an optional single cooperative selection.
   *
   * @param userId - Created user id from CreateAccount
   */
  const buildCreateProfileParams = (userId: string) => {
    let cooperativeIds: string[] | undefined;
    if (isAgentCoopMode) {
      cooperativeIds = (agentCooperativeIds ?? []).map(String).filter(Boolean);
    } else if (cooperativeId != null) {
      cooperativeIds = [String(cooperativeId)];
    }

    return {
      userType: 'Farmer',
      userId,
      businessCode: businessCode ?? '',
      ...(cooperativeIds?.length ? { cooperativeIds } : {}),
    };
  };

  const buildCreateProfilePayload = (userId: string) => {
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    return {
      onboardedByUserId: currentUser?.id ?? '',
      id: userId,
      phoneNumber: sanitizePhoneNumber(phoneNumber) || '',
      email: email || '',
      createdOn: new Date().toISOString(),
      createdBy: userId,
      dateModified: new Date().toISOString(),
      modifiedBy: userId,
      firstName: firstName || '',
      fullName: fullName.trim() || '',
      middleName: middleName || '',
      lastName: lastName || '',
      location: selectedWard?.name ?? '',
      state: selectedState?.state ?? '',
      lga: selectedLga?.name ?? '',
      ward: selectedWard?.name ?? '',
      gender: gender || '',
      dateOfBirth: dateOfBirth || '',
      bvn: normalizeNinBvnInput(bvn) || '',
      nin: normalizeNinBvnInput(nin) || '',
      farmerCategory: farmerCategory || '',
      yearsInAgric: yearsInAgric || 0,
      highestLevelOfEducation: highestLevelOfEducation || '',
      valueChainDto: emptyValueChainDto,
    };
  };

  const handleCreateProfile = async (userIdOverride?: string) => {
    if (!businessCode) {
      toast.error('Business code not found');
      return;
    }
    const userId = userIdOverride ?? createdUserId;
    if (!userId) {
      toast.error('User ID not found. Please start over.');
      return;
    }
    if (!validateStep2Fields()) return;
    if (isAgentCoopMode && !(agentCooperativeIds?.length)) {
      toast.error('Membership cooperative id is missing. Please reopen from membership details.');
      return;
    }

    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return;
    }

    try {
      setIsLoading(true);
      await authApis.CreateProfile(
        buildCreateProfileParams(userId),
        buildCreateProfilePayload(userId),
      );
      toast.success('Farmer added successfully');
      onClose();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to add farmer'));
    } finally {
      setIsLoading(false);
    }
  };

  /** Agent-coop: CreateAccount then CreateProfile with cooperativeIds on submit. */
  const handleAgentCoopSubmit = async () => {
    if (!validateStep2Fields()) return;
    if (!validateStep1Fields(true)) return;
    if (!(agentCooperativeIds?.length)) {
      toast.error('Membership cooperative id is missing. Please reopen from membership details.');
      return;
    }
    try {
      setIsLoading(true);
      const userId = await handleCreateAccount();
      if (!userId) return;
      await authApis.CreateProfile(
        buildCreateProfileParams(userId),
        buildCreateProfilePayload(userId),
      );
      toast.success('Farmer added successfully');
      onClose();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to add farmer'));
    } finally {
      setIsLoading(false);
    }
  };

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
    const payload: CreateMembershipFarmerPayload = {
      bvn: normalizeNinBvnInput(bvn) || '',
      nin: normalizeNinBvnInput(nin) || '',
      phoneNumber: sanitizePhoneNumber(phoneNumber),
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      gender: gender || '',
      dateOfBirth: dateOfBirth || '',
      location: selectedWard.name || '',
      state: selectedState.state || '',
      lga: selectedLga.name || '',
      ward: selectedWard.name || '',
      farmerCategory: farmerCategory || '',
      highestLevelOfEducation: highestLevelOfEducation || '',
      yearsInAgric: yearsInAgric || 0,
      valueChainDto: [],
    };
    try {
      setIsLoading(true);
      await createMembershipFarmer({ businessCode, userType: 'Farmer' }, payload);
      toast.success('Farmer added successfully');
      onClose();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to add farmer'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (membershipId || isAgentCoopMode) {
        if (validateStep1Fields(true)) setStep(2);
      } else {
        void (async () => {
          if (!validateStep1Fields(false)) return;
          try {
            setIsLoading(true);
            const userId = await handleCreateAccount();
            if (userId) {
              setStep(2);
              toast.success('Account created successfully');
            }
          } catch (error: unknown) {
            toast.error(getApiErrorMessage(error, 'Account creation failed'));
          } finally {
            setIsLoading(false);
          }
        })();
      }
    } else if (step === 2) {
      if (!validateStep2Fields()) return;
      setStep(skipsCooperativeStep ? 4 : 3);
    } else if (step === 3) {
      setStep(4);
    } else if (step === 4) {
      if (isAgentCoopMode) {
        void handleAgentCoopSubmit();
      } else if (membershipId) {
        void handleCreateMembershipFarmer();
      } else {
        void handleCreateProfile();
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      if (step === 4 && skipsCooperativeStep) {
        setStep(2);
      } else {
        setStep((prev) => Math.max(prev - 1, 1));
      }
    }
  };

  const handleEditSection = (sectionStep: number) => {
    setStep(sectionStep);
  };

  const formStepCount = skipsCooperativeStep ? 2 : 3;
  const displayStep =
    step === 4 ? formStepCount : Math.min(step, formStepCount);
  const showStepBadge = step < 4;
  const selectedCooperative = cooperativeId
    ? cooperatives.find((c) => c.id === cooperativeId)
    : undefined;

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-full">
        <div className="px-6 pt-4 pb-6 border-b border-[#e4e4e6]">
          <div className="flex items-center justify-center mb-4">
            <img src={Drawer_Farmer_Icon} alt="Drawer Farmer Icon" />
          </div>
          {step === 4 ? (
            <>
              <h1 className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">
                Review & Confirmation
              </h1>
              <p className="text-[#686868] text-[13px] text-center">
                Please review the farmer&apos;s information carefully before saving
              </p>
            </>
          ) : (
            <>
              <h1 className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">
                Add Farmer
              </h1>
              <p className="text-[#686868] text-[13px] text-center">
                Enter the farmer&apos;s details to register them on the platform.
              </p>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="bg-[#fcfcfc]">
            {showStepBadge ? (
              <div className="px-6 pt-4">
                <span className="px-[12px] py-[6px] bg-[#ffffff] text-[#686868] text-[13px] border border-[#E5E5E5] rounded-full">
                  Step {displayStep} of {formStepCount}
                </span>
              </div>
            ) : null}
            {step === 1 ? (
              <AddFarmerIdentityStep
                nin={nin}
                bvn={bvn}
                firstName={firstName}
                lastName={lastName}
                middleName={middleName}
                gender={gender}
                dateOfBirth={dateOfBirth}
                email={email}
                phoneNumber={phoneNumber}
                showExtendedIdentityFields={showExtendedFields}
                onNinChange={setNin}
                onBvnChange={setBvn}
                onFirstNameChange={setFirstName}
                onLastNameChange={setLastName}
                onMiddleNameChange={setMiddleName}
                onGenderChange={setGender}
                onDateOfBirthChange={setDateOfBirth}
                onEmailChange={setEmail}
                onPhoneNumberChange={setPhoneNumber}
              />
            ) : null}
            {step === 2 ? (
              <AddFarmerLocationStep
                selectedState={selectedState}
                selectedLga={selectedLga}
                selectedWard={selectedWard}
                farmerCategory={farmerCategory}
                highestLevelOfEducation={highestLevelOfEducation}
                yearsInAgric={yearsInAgric}
                showFarmingProfileExtras={showExtendedFields}
                stateSearchTerm={stateSearchTerm}
                lgaSearchTerm={lgaSearchTerm}
                wardSearchTerm={wardSearchTerm}
                isStateDropdownOpen={isStateDropdownOpen}
                isLgaDropdownOpen={isLgaDropdownOpen}
                isWardDropdownOpen={isWardDropdownOpen}
                filteredStates={filteredStates}
                filteredLgas={filteredLgas}
                filteredWards={filteredWards}
                onStateSearchTermChange={setStateSearchTerm}
                onLgaSearchTermChange={setLgaSearchTerm}
                onWardSearchTermChange={setWardSearchTerm}
                onToggleStateDropdown={() => {
                  setIsStateDropdownOpen((open) => !open);
                  setIsLgaDropdownOpen(false);
                  setIsWardDropdownOpen(false);
                }}
                onToggleLgaDropdown={() => {
                  setIsLgaDropdownOpen((open) => !open);
                  setIsStateDropdownOpen(false);
                  setIsWardDropdownOpen(false);
                }}
                onToggleWardDropdown={() => {
                  setIsWardDropdownOpen((open) => !open);
                  setIsStateDropdownOpen(false);
                  setIsLgaDropdownOpen(false);
                }}
                onSelectState={(state) => {
                  setSelectedState(state);
                  setSelectedLga(null);
                  setSelectedWard(null);
                  setCities([]);
                  setWards([]);
                  setIsStateDropdownOpen(false);
                  setStateSearchTerm('');
                }}
                onSelectLga={(lga) => {
                  setSelectedLga(lga);
                  setSelectedWard(null);
                  setWards([]);
                  setIsLgaDropdownOpen(false);
                  setLgaSearchTerm('');
                }}
                onSelectWard={(ward) => {
                  setSelectedWard(ward);
                  setIsWardDropdownOpen(false);
                  setWardSearchTerm('');
                }}
                onFarmerCategoryChange={setFarmerCategory}
                onEducationChange={setHighestLevelOfEducation}
                onYearsInAgricChange={setYearsInAgric}
              />
            ) : null}
            {step === 3 && !skipsCooperativeStep ? (
              <div className="px-6 py-4">
                <div className="mb-6">
                  <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">
                    Assign cooperative (Optional)
                  </h2>
                  <p className="text-[#686868] text-[13px]">
                    You can link this farmer to a cooperative now, or skip and do it
                    later.
                  </p>
                </div>
                <label className="block text-[13px] text-[#686868] mb-1">
                  Select cooperative
                </label>
                <div className="relative">
                  <div
                    className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
                    onClick={() => setIsCoopDropdownOpen(!isCoopDropdownOpen)}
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
                    <span
                      className={`text-[13px] ${cooperativeId ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}
                    >
                      {selectedCooperative?.name ?? 'Select'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#686868]" />
                  </div>
                  {isCoopDropdownOpen ? (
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
                          {typeof coop.name === 'string'
                            ? coop.name
                            : 'Unnamed cooperative'}
                        </div>
                      ))}
                      {filteredCooperatives.length === 0 ? (
                        <div className="px-3 py-2 text-[#686868] text-[13px]">
                          No cooperative found
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
            {step === 4 ? (
              <AddFarmerReviewStep
                email={email}
                phoneNumber={phoneNumber}
                firstName={firstName}
                middleName={middleName}
                lastName={lastName}
                gender={gender}
                dateOfBirth={dateOfBirth}
                bvn={bvn}
                nin={nin}
                selectedState={selectedState}
                selectedLga={selectedLga}
                selectedWard={selectedWard}
                farmerCategory={farmerCategory}
                highestLevelOfEducation={highestLevelOfEducation}
                yearsInAgric={yearsInAgric}
                showExtendedReviewFields={showExtendedFields}
                membershipId={membershipId}
                assignedMembershipName={assignedMembershipName}
                cooperativeName={
                  typeof selectedCooperative?.name === 'string'
                    ? selectedCooperative.name
                    : undefined
                }
                onEditSection={handleEditSection}
              />
            ) : null}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between gap-4 bg-[#ffffff]">
          <button
            type="button"
            onClick={step === 1 || step === 4 ? onClose : handleBack}
            className="px-4 py-2 w-full justify-center border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
            disabled={isLoading}
          >
            {step === 1 || step === 4 ? 'Cancel' : 'Go back'}
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={isLoading}
            className="px-4 py-2 w-full justify-center bg-[#059669] rounded-[12px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? 'Loading...' : null}
            {!isLoading && step === 4 ? 'Add farmer' : null}
            {!isLoading && step !== 4 ? 'Continue' : null}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default AddFarmerDrawer;
