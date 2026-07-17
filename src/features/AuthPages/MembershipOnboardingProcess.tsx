import { motion } from 'framer-motion';
import { ChevronDown, Search, Loader2, CheckCircle2, Pencil } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import {
  Email_Icon,
  Phone_Icon,
  Password_Icon,
  Eye_Off_Icon,
  Eye_Open_Icon,
  Arrow_Right_Icon,
  Edit_Icon,
} from '@/assets/images';
import { AuthWrapper } from '@/components/auth';
import { emailRegex, sanitizePhoneNumber, validatePhoneNumber } from '@/helperFunction/utils';
import { useAppSelector } from '@/hooks';
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
  Wards,
  WardResponse,
} from '@/services/admin/agents/types';
import { getMembershipTypes } from '@/services/agent';
import { CreateMembershipPayload, MembershipType } from '@/services/agent/type';
import authApis from '@/services/auth/authApis';
import { CreateAccountPayloadTypes } from '@/services/auth/types';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { interpretCreateAccountResponse } from '@/utils/createAccountFlow';
import { UserType } from '@/utils/functions/Enums';

interface MembershipOnboardingProcessProps {
  onGoBack?: () => void;
}

const MembershipOnboardingProcess = ({ onGoBack }: MembershipOnboardingProcessProps) => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode) || import.meta.env.VITE_BUSINESS_CODE || '';

  const [step, setStep] = useState(1);
  const [selectedTab, setSelectedTab] = useState<'phone' | 'email'>('phone');
  const [showPhonePin, setShowPhonePin] = useState(false);
  const [showConfirmPhonePin, setShowConfirmPhonePin] = useState(false);
  const [showEmailPin, setShowEmailPin] = useState(false);
  const [showConfirmEmailPin, setShowConfirmEmailPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdUserId, setCreatedUserId] = useState<string>('');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [phoneNumberError, setPhoneNumberError] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneNumberTouched, setPhoneNumberTouched] = useState(false);

  const [formData, setFormData] = useState<CreateAccountPayloadTypes>({
    phoneNumber: '',
    email: '',
    pin: '',
    password: '',
  });
  const [confirmPin, setConfirmPin] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [membershipName, setMembershipName] = useState('');
  const [membershipTypeId, setMembershipTypeId] = useState<number | null>(null);
  const [membershipTypes, setMembershipTypes] = useState<MembershipType[]>([]);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);

  const [leaderFirstName, setLeaderFirstName] = useState('');
  const [leaderLastName, setLeaderLastName] = useState('');
  const [leaderMiddleName, setLeaderMiddleName] = useState('');
  const [leaderGender, setLeaderGender] = useState('');
  const [leaderDateOfBirth, setLeaderDateOfBirth] = useState('');
  const [makeLeaderFarmer, setMakeLeaderFarmer] = useState(false);

  const stateDropdownRef = useRef<HTMLDivElement>(null);
  const lgaDropdownRef = useRef<HTMLDivElement>(null);
  const wardDropdownRef = useRef<HTMLDivElement>(null);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  const isEmailValid = emailRegex.test(formData.email ?? '');
  const isPhoneNumberValid = validatePhoneNumber(formData.phoneNumber ?? '');

  const getStatesList = useCallback(async () => {
    if (!businessCode) return;
    try {
      const response: StatesResponse = await sharedApis.getStates({ businessCode });
      setStates(response.data);
    } catch (error) {
      console.error('Error fetching states:', error);
    }
  }, [businessCode]);

  useEffect(() => {
    void getStatesList();
  }, [getStatesList]);

  useEffect(() => {
    const fetchMembershipTypes = async () => {
      if (!businessCode) return;
      try {
        const response = await getMembershipTypes({ businessCode });
        const { data } = response;
        setMembershipTypes(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching membership types:', error);
        setMembershipTypes([]);
      }
    };
    void fetchMembershipTypes();
  }, [businessCode]);

  useEffect(() => {
    const getCities = async () => {
      if (selectedState?.stateId && businessCode) {
        try {
          const response: CitiesResponse = await sharedApis.getCities({
            stateId: Number(selectedState.stateId),
            businessCode,
          });
          setCities(response.data);
        } catch (error) {
          console.error('Error fetching cities:', error);
        }
      } else {
        setCities([]);
        setSelectedLga(null);
        setSelectedWard(null);
        setWards([]);
      }
    };
    void getCities();
  }, [selectedState, businessCode]);

  useEffect(() => {
    const getWardsList = async () => {
      if (selectedLga?.lgaId && businessCode) {
        try {
          const response: WardResponse = await sharedApis.getWards({
            lgaId: Number(selectedLga.lgaId),
            businessCode,
          });
          setWards(response.data);
        } catch (error) {
          console.error('Error fetching wards:', error);
        }
      } else {
        setWards([]);
        setSelectedWard(null);
      }
    };
    void getWardsList();
  }, [selectedLga, businessCode]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (stateDropdownRef.current && !stateDropdownRef.current.contains(event.target as Node)) {
        setIsStateDropdownOpen(false);
      }
      if (lgaDropdownRef.current && !lgaDropdownRef.current.contains(event.target as Node)) {
        setIsLgaDropdownOpen(false);
      }
      if (wardDropdownRef.current && !wardDropdownRef.current.contains(event.target as Node)) {
        setIsWardDropdownOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(event.target as Node)) {
        setIsTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const filteredLgas = cities.filter((lga) =>
    lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );
  const filteredWards = wards.filter((ward) =>
    ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
  );
  const selectedMembershipType = membershipTypes.find((t) => t.id === membershipTypeId);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const nextValue = name === 'phoneNumber' ? sanitizePhoneNumber(value) : value;
    setFormData((prev) => ({ ...prev, [name]: nextValue }));
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    if (/^\d{0,6}$/.test(value)) setFormData((prev) => ({ ...prev, pin: value }));
  };

  const handleConfirmPinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    if (/^\d{0,6}$/.test(value)) setConfirmPin(value);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, password: e.target.value }));
  };

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setConfirmPassword(e.target.value);
  };

  const handleTabSwitch = (tab: 'phone' | 'email') => {
    if (tab === 'email') {
      setFormData((prev) => ({ ...prev, phoneNumber: '', pin: '' }));
      setConfirmPin('');
      setPhoneNumberError(false);
      setPhoneNumberTouched(false);
    } else {
      setFormData((prev) => ({ ...prev, email: '', password: '' }));
      setConfirmPassword('');
      setEmailError(false);
      setEmailTouched(false);
    }
    setSelectedTab(tab);
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    setEmailError(!emailRegex.test(formData.email || ''));
  };

  const handlePhoneNumberBlur = () => {
    setPhoneNumberTouched(true);
    setPhoneNumberError(!validatePhoneNumber(formData.phoneNumber ?? ''));
  };

  const handleCreateAccount = async () => {
    if (selectedTab === 'email') {
      if (!formData.email || !isEmailValid) {
        toast.error('Please enter a valid email address');
        return;
      }
      if (!formData.password || formData.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }
      if (formData.password !== confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
    } else {
      if (!formData.phoneNumber || !isPhoneNumberValid) {
        toast.error('Please enter a valid phone number (11 digits)');
        return;
      }
      if (!formData.pin || formData.pin.length < 4 || formData.pin.length > 6) {
        toast.error('PIN must be between 4 and 6 digits');
        return;
      }
      if (formData.pin !== confirmPin) {
        toast.error('PINs do not match');
        return;
      }
    }

    try {
      setIsCreatingAccount(true);
      const params = { userType: UserType.MEMBERSHIP, businessCode };
      const payload: CreateAccountPayloadTypes = {
        email: '',
        password: '',
        phoneNumber: '',
        pin: '',
      };
      if (selectedTab === 'email') {
        payload.email = formData.email;
        payload.password = formData.password;
      } else {
        payload.phoneNumber = formData.phoneNumber;
        payload.pin = formData.pin;
      }
      const response = await authApis.CreateAccount(params, payload);
      const outcome = interpretCreateAccountResponse(response);

      if (outcome.isExisting) {
        toast.success(outcome.message);
        void navigate('/login');
        return;
      }

      setCreatedUserId(outcome.userId);
      setStep(2);
      toast.success(outcome.message);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Account creation failed');
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const nextStep = () => {
    if (step === 1) {
      void handleCreateAccount();
      return;
    }
    if (step === 2) {
      if (!membershipName.trim()) {
        toast.error('Please enter membership name');
        return;
      }
      if (!membershipTypeId) {
        toast.error('Please select membership type');
        return;
      }
      if (!selectedState || !selectedLga || !selectedWard) {
        toast.error('Please select State, LGA, and Ward');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!leaderFirstName.trim() || !leaderLastName.trim()) {
        toast.error('Please enter leader first and last name');
        return;
      }
      if (!leaderGender) {
        toast.error('Please select gender');
        return;
      }
      setStep(4);
      return;
    }
    if (step === 4) {
      void handleCreateProfile();
    }
  };

  const handleCreateProfile = async () => {
    if (!createdUserId || !businessCode) {
      toast.error('Session error. Please start over.');
      return;
    }
    if (!selectedState || !selectedLga || !selectedWard || !membershipTypeId) {
      toast.error('Missing membership or location details.');
      return;
    }

    const email = formData.email ?? '';
    const phoneNumber = (formData.phoneNumber ?? '').replace(/\D/g, '');
    const location = [selectedState.state, selectedLga.name, selectedWard.name].filter(Boolean).join(', ');

    const payload: CreateMembershipPayload = {
      memberShipTypeId: membershipTypeId,
      name: membershipName.trim(),
      location: location || selectedWard.name,
      state: selectedState.state,
      lga: selectedLga.name,
      ward: selectedWard.name,
      email,
      phoneNumber,
      membershipLeaderFirstName: leaderFirstName.trim(),
      membershipLeaderMiddleName: leaderMiddleName.trim(),
      membershipLeaderLastName: leaderLastName.trim(),
      membershipLeaderGender: leaderGender,
    };

    try {
      setIsLoading(true);
      await authApis.CreateProfile(
        { userType: UserType.MEMBERSHIP, userId: createdUserId, businessCode },
        payload
      );
      toast.success('Membership onboarding completed successfully.');
      setIsSuccess(true);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Onboarding failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditSection = (targetStep: number) => {
    setStep(targetStep);
  };

  const prevStep = () => {
    if (step === 1 && onGoBack) {
      onGoBack();
    } else {
      setStep((prev) => Math.max(prev - 1, 1));
    }
  };

  if (isSuccess) {
    return (
      <AuthWrapper>
        <div className="w-full max-w-md flex flex-col gap-[32px] items-center text-center">
          <div className="w-16 h-16 bg-[#059669] rounded-[16px] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col gap-[8px]">
            <h1 className="text-[32px] font-medium text-[#1E1E1E]">Welcome to NomaOS</h1>
            <p className="text-[16px] font-normal text-[#686868]">
              Your membership account has been created successfully. You can now sign in and access your dashboard.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => navigate('/login')}
            className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)]"
          >
            Go to sign in
          </motion.button>
        </div>
      </AuthWrapper>
    );
  }

  return (
    <AuthWrapper>
      <div className="w-full max-w-md flex flex-col gap-[16px]">
        <div className="flex items-center gap-2">
          <div className="bg-[#ffffff] w-[92px] h-[28px] flex items-center justify-center border border-[#e5e5e5] rounded-full">
            <span className="text-[15px] font-normal text-[#686868]">Step {step} of 4</span>
          </div>
        </div>

        <div className="flex flex-col gap-[24px]">
          {step === 1 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Create your account
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Create your NomaOS membership account using your email address or phone number.
                </p>
              </div>

              <div className="flex bg-[#f7f7f7] border border-[#E9E9E9] rounded-[12px] p-[4px]">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('phone')}
                  className={`flex-1 py-2 text-center rounded-[10px] transition ${selectedTab === 'phone'
                    ? 'bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular'
                    : 'text-[#686868] text-[16px] leading-[21.12px] font-regular'
                    }`}
                >
                  Phone Number
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('email')}
                  className={`flex-1 py-2 text-center rounded-[10px] transition ${selectedTab === 'email'
                    ? 'bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular'
                    : 'text-[#686868] text-[16px] leading-[21.12px] font-regular'
                    }`}
                >
                  Email Address
                </button>
              </div>

              {selectedTab === 'email' ? (
                <>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      Email Address
                    </label>
                    <div className="relative">
                      <img src={Email_Icon} alt="email" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type="email"
                        name="email"
                        placeholder="Enter email address"
                        value={formData.email || ''}
                        onChange={handleChange}
                        onBlur={handleEmailBlur}
                        className={`w-full border rounded-[12px] p-[16px] pl-10 focus:outline-none ${emailTouched && emailError ? 'border-red-500' : 'border-[#E4E4E6] focus:border-green-500'
                          }`}
                      />
                      {emailTouched && emailError && (
                        <p className="text-[14px] text-red-600 mt-1">Please enter a valid email address</p>
                      )}
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      Password
                    </label>
                    <div className="relative">
                      <img src={Password_Icon} alt="password" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type={showEmailPin ? 'text' : 'password'}
                        name="password"
                        placeholder="Enter password"
                        value={formData.password || ''}
                        onChange={handlePasswordChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowEmailPin(!showEmailPin)}
                      >
                        {showEmailPin ? (
                          <img src={Eye_Off_Icon} alt="eye-off" className="w-5 h-5" />
                        ) : (
                          <img src={Eye_Open_Icon} alt="eye-open" className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <img src={Password_Icon} alt="password" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type={showConfirmEmailPin ? 'text' : 'password'}
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={handleConfirmPasswordChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowConfirmEmailPin(!showConfirmEmailPin)}
                      >
                        {showConfirmEmailPin ? (
                          <img src={Eye_Off_Icon} alt="eye-off" className="w-5 h-5" />
                        ) : (
                          <img src={Eye_Open_Icon} alt="eye-open" className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      Phone Number
                    </label>
                    <div className="relative">
                      <img src={Phone_Icon} alt="phone" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type="tel"
                        name="phoneNumber"
                        placeholder="Enter phone number (e.g. 08012345678)"
                        value={formData.phoneNumber ?? ''}
                        onChange={handleChange}
                        onBlur={handlePhoneNumberBlur}
                        className={`w-full border rounded-[12px] p-[16px] pl-10 focus:outline-none ${phoneNumberTouched && phoneNumberError ? 'border-red-500' : 'border-[#E4E4E6] focus:border-green-500'
                          }`}
                      />
                      {phoneNumberTouched && phoneNumberError && (
                        <p className="text-[14px] text-red-600 mt-1">Please enter a valid phone number (11 digits)</p>
                      )}
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      4 digit or 6 digit PIN
                    </label>
                    <div className="relative">
                      <img src={Password_Icon} alt="pin" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type={showPhonePin ? 'text' : 'password'}
                        name="pin"
                        placeholder="Enter pin"
                        value={formData.pin ?? ''}
                        onChange={handlePinChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowPhonePin(!showPhonePin)}
                      >
                        {showPhonePin ? (
                          <img src={Eye_Off_Icon} alt="eye-off" className="w-5 h-5" />
                        ) : (
                          <img src={Eye_Open_Icon} alt="eye-open" className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                      Confirm PIN
                    </label>
                    <div className="relative">
                      <img src={Password_Icon} alt="pin" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type={showConfirmPhonePin ? 'text' : 'password'}
                        placeholder="Confirm pin"
                        value={confirmPin}
                        onChange={handleConfirmPinChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowConfirmPhonePin(!showConfirmPhonePin)}
                      >
                        {showConfirmPhonePin ? (
                          <img src={Eye_Off_Icon} alt="eye-off" className="w-5 h-5" />
                        ) : (
                          <img src={Eye_Open_Icon} alt="eye-open" className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <motion.button
                whileHover={{ scale: 1.05 }}
                type="button"
                onClick={nextStep}
                disabled={
                  isCreatingAccount ||
                  (selectedTab === 'email' &&
                    (!isEmailValid ||
                      !formData.password ||
                      formData.password.length < 6 ||
                      formData.password !== confirmPassword)) ||
                  (selectedTab === 'phone' &&
                    (!isPhoneNumberValid ||
                      !formData.pin ||
                      formData.pin.length < 4 ||
                      formData.pin !== confirmPin))
                }
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingAccount ? (
                  <Loader2 className="animate-spin w-5 h-5" />
                ) : (
                  <>Next <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4" /></>
                )}
              </motion.button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Tell us about the membership
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Tell us about the membership you are onboarding.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                    Membership name
                  </label>
                  <input
                    type="text"
                    value={membershipName}
                    onChange={(e) => setMembershipName(e.target.value)}
                    placeholder="Enter membership name"
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>

                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
                    Membership type
                  </label>
                  <div className="relative" ref={typeDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-3 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsTypeDropdownOpen(!isTypeDropdownOpen);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Select membership type"
                    >
                      <span className={`text-[14px] ${selectedMembershipType ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedMembershipType?.name ?? 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isTypeDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>
                    {isTypeDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                        {membershipTypes.map((type) => (
                          <div
                            key={type.id}
                            className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                            onClick={() => {
                              setMembershipTypeId(type.id);
                              setIsTypeDropdownOpen(false);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setMembershipTypeId(type.id);
                                setIsTypeDropdownOpen(false);
                              }
                            }}
                            role="button"
                            tabIndex={0}
                          >
                            {type.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">State</label>
                  <div className="relative" ref={stateDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-3 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsStateDropdownOpen(!isStateDropdownOpen);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <span className={`text-[14px] ${selectedState ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedState?.state ?? 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] ${isStateDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>
                    {isStateDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                        <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                          <input
                            type="text"
                            placeholder="Search state..."
                            value={stateSearchTerm}
                            onChange={(e) => setStateSearchTerm(e.target.value)}
                            className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        {filteredStates.map((state) => (
                          <div
                            key={state.stateId}
                            className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                            onClick={() => {
                              setSelectedState(state);
                              setIsStateDropdownOpen(false);
                              setStateSearchTerm('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedState(state);
                                setIsStateDropdownOpen(false);
                                setStateSearchTerm('');
                              }
                            }}
                            role="button"
                            tabIndex={0}
                          >
                            {state.state}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {selectedState && (
                  <div className="flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">LGA</label>
                    <div className="relative" ref={lgaDropdownRef}>
                      <div
                        className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-3 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                        onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setIsLgaDropdownOpen(!isLgaDropdownOpen);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <span className={`text-[14px] ${selectedLga ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                          {selectedLga?.name ?? 'Select'}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-[#686868] ${isLgaDropdownOpen ? 'rotate-180' : ''}`} />
                      </div>
                      {isLgaDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                          <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                            <input
                              type="text"
                              placeholder="Search LGA..."
                              value={lgaSearchTerm}
                              onChange={(e) => setLgaSearchTerm(e.target.value)}
                              className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                          {filteredLgas.map((lga) => (
                            <div
                              key={lga.lgaId}
                              className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                              onClick={() => {
                                setSelectedLga(lga);
                                setIsLgaDropdownOpen(false);
                                setLgaSearchTerm('');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedLga(lga);
                                  setIsLgaDropdownOpen(false);
                                  setLgaSearchTerm('');
                                }
                              }}
                              role="button"
                              tabIndex={0}
                            >
                              {lga.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {selectedLga && (
                  <div className="flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Ward</label>
                    <div className="relative" ref={wardDropdownRef}>
                      <div
                        className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-3 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                        onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setIsWardDropdownOpen(!isWardDropdownOpen);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <span className={`text-[14px] ${selectedWard ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                          {selectedWard?.name ?? 'Select'}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-[#686868] ${isWardDropdownOpen ? 'rotate-180' : ''}`} />
                      </div>
                      {isWardDropdownOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                          <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                            <input
                              type="text"
                              placeholder="Search ward..."
                              value={wardSearchTerm}
                              onChange={(e) => setWardSearchTerm(e.target.value)}
                              className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                          {filteredWards.map((ward) => (
                            <div
                              key={ward.wardId}
                              className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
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
                            >
                              {ward.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>



              <motion.button
                whileHover={{ scale: 1.02 }}
                type="button"
                onClick={nextStep}
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2"
              >
                Continue <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4" />
              </motion.button>
              <button type="button" onClick={prevStep} className="text-[14px] text-[#686868] hover:underline">
                Go back
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Membership Leader Details
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Add the primary leader for this membership. The leader will serve as the main contact person for this membership.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">First name</label>
                    <input
                      type="text"
                      value={leaderFirstName}
                      onChange={(e) => setLeaderFirstName(e.target.value)}
                      placeholder="Enter first name"
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                    />
                  </div>
                  <div className="flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Last name</label>
                    <input
                      type="text"
                      value={leaderLastName}
                      onChange={(e) => setLeaderLastName(e.target.value)}
                      placeholder="Enter last name"
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Middle name</label>
                  <input
                    type="text"
                    value={leaderMiddleName}
                    onChange={(e) => setLeaderMiddleName(e.target.value)}
                    placeholder="Enter middle name (optional)"
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Gender</label>
                  <select
                    value={leaderGender}
                    onChange={(e) => setLeaderGender(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500 bg-white"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Date of birth</label>
                  <input
                    type="date"
                    value={leaderDateOfBirth}
                    onChange={(e) => setLeaderDateOfBirth(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="makeLeaderFarmer"
                    checked={makeLeaderFarmer}
                    onChange={(e) => setMakeLeaderFarmer(e.target.checked)}
                    className="rounded border-[#E4E4E6] text-[#059669] focus:ring-[#059669]"
                  />
                  <label htmlFor="makeLeaderFarmer" className="text-[14px] text-[#686868]">
                    Make this leader a farmer
                  </label>
                </div>
              </div>



              <motion.button
                whileHover={{ scale: 1.02 }}
                type="button"
                onClick={nextStep}
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2"
              >
                Continue <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4" />
              </motion.button>
              <button type="button" onClick={prevStep} className="text-[14px] text-[#686868] hover:underline">Go back</button>

            </>
          )}

          {step === 4 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Review your details
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Confirm the information below before completing onboarding.
                </p>
              </div>

              <div className="flex flex-col gap-4 border border-[#EFEFF3] rounded-[16px] p-4 bg-white">
                <div className=" border-b border-[#EFEFF3] px-4 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[16px] font-medium text-[#1E1E1E]">Membership Summary</span>
                    <button
                      type="button"
                      onClick={() => handleEditSection(2)}
                      className="flex items-center gap-1 text-[14px] text-[#059669]"
                    >
                      <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Name:</strong> {membershipName || '—'}
                  </p>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Type:</strong> {selectedMembershipType?.name ?? '—'}
                  </p>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Location:</strong>{' '}
                    {selectedState && selectedLga && selectedWard
                      ? `${selectedState.state}, ${selectedLga.name}, ${selectedWard.name}`
                      : '—'}
                  </p>
                </div>

                <div className="px-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[14px] font-medium text-[#686868]">Leader Summary</span>
                    <button
                      type="button"
                      onClick={() => handleEditSection(3)}
                      className="flex items-center gap-1 text-[14px] text-[#059669]"
                    >
                      <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Full name:</strong>{' '}
                    {[leaderFirstName, leaderMiddleName, leaderLastName].filter(Boolean).join(' ') || '—'}
                  </p>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Gender:</strong> {leaderGender || '—'}
                  </p>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Date of birth:</strong> {leaderDateOfBirth || '—'}
                  </p>
                  <p className="text-[14px] text-[#686868]">
                    <strong>Farmer status:</strong> {makeLeaderFarmer ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>


              <motion.button
                whileHover={{ scale: 1.02 }}
                type="button"
                onClick={nextStep}
                disabled={isLoading}
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin w-5 h-5" />
                ) : (
                  'Create account'
                )}
              </motion.button>
              <button type="button" onClick={prevStep} className="text-[14px] text-[#686868] hover:underline">Go back</button>
            </>
          )}
        </div>

        {step === 1 && (
          <button
            type="button"
            onClick={prevStep}
            className="text-[14px] font-medium text-[#686868] "
          >
            Go back
          </button>
        )}
      </div>
    </AuthWrapper>
  );
};

export default MembershipOnboardingProcess;
