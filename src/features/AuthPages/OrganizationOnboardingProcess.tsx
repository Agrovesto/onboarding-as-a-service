/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, Search, ChevronDown } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';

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
import { emailRegex, sanitizePhoneNumber, validatePhoneNumber, PHONE_NUMBER_INVALID_MESSAGE } from '@/helperFunction/utils';
import { useAppDispatch } from '@/hooks';
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
} from '@/services/admin/agents/types';
import authApis from '@/services/auth/authApis';
import {
  CreateAccountPayloadTypes,
  OrganizationType,
  ManagerRole,
} from '@/services/auth/types';
import { createOrganizationProfile } from '@/services/organization';
import { OrganizationProfilePayload } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getEnvBusinessCode } from '@/utils/businessEnv';
import { interpretCreateAccountResponse } from '@/utils/createAccountFlow';
import { ensureAuthBusinessBootstrap } from '@/utils/ensureAuthBusinessBootstrap';
import { UserType } from '@/utils/functions/Enums';

const ORGANIZATION_TYPES: OrganizationType[] = [
  'Business',
  'Limited Liability',
  'Public Limited Liability',
  'NGO',
];

const MANAGER_ROLES: ManagerRole[] = [
  'Admin',
  'Director',
  'COO',
  'CEO',
  'CTO',
];

const ORGANIZATION_TYPE_MAP: Record<OrganizationType, string> = {
  Business: 'Business',
  'Limited Liability': 'LLC',
  'Public Limited Liability': 'PLC',
  NGO: 'NGO',
};

interface OrganizationOnboardingProcessProps {
  onGoBack?: () => void;
}

const OrganizationOnboardingProcess = ({ onGoBack }: OrganizationOnboardingProcessProps) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const businessCodeFromStore = useSelector(selectBusinessCode);
  const bsCd = businessCodeFromStore || getEnvBusinessCode();

  useEffect(() => {
    void ensureAuthBusinessBootstrap(dispatch, searchParams);
  }, [dispatch, searchParams]);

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
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [selectedState, setSelectedState] = useState<States | undefined>();
  const [selectedLga, setSelectedLga] = useState<Cities | undefined>();
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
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

  const [contactEmail, setContactEmail] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [organizationType, setOrganizationType] = useState<OrganizationType | ''>('');
  const [cacNumber, setCacNumber] = useState('');
  const [address, setAddress] = useState('');

  const [managerFirstName, setManagerFirstName] = useState('');
  const [managerLastName, setManagerLastName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPhone, setManagerPhone] = useState('');
  const [managerRole, setManagerRole] = useState<ManagerRole | ''>('');


  const isEmailValid = emailRegex.test(formData.email ?? '');
  const isPhoneNumberValid = validatePhoneNumber(formData.phoneNumber ?? '');

  const getStates = async () => {
    if (!bsCd) return;
    try {
      const response: StatesResponse = await sharedApis.getStates({ businessCode: bsCd });
      setStates(response.data);
    } catch (error) {
      console.error('Error fetching states:', error);
    }
  };

  useEffect(() => {
    void getStates();
  }, []);

  const getCities = async () => {
    if (!selectedState?.stateId || !bsCd) return;
    try {
      const response: CitiesResponse = await sharedApis.getCities({
        stateId: Number(selectedState.stateId),
        businessCode: bsCd,
      });
      setCities(response.data);
    } catch (error) {
      console.error('Error fetching cities:', error);
    }
  };

  useEffect(() => {
    if (selectedState) {
      void getCities();
      setSelectedLga(undefined);
    } else {
      setCities([]);
      setSelectedLga(undefined);
    }
  }, [selectedState]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const filteredLgas = cities.filter((lga) =>
    lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );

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
        toast.error(PHONE_NUMBER_INVALID_MESSAGE);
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
      const params = { userType: UserType.ORGANIZATION, businessCode: bsCd };
      const payload: CreateAccountPayloadTypes =
        selectedTab === 'email'
          ? { email: formData.email, password: formData.password }
          : { phoneNumber: formData.phoneNumber, pin: formData.pin };
      const response = await authApis.CreateAccount(params, payload);
      const outcome = interpretCreateAccountResponse(response);

      if (outcome.shouldLogin) {
        toast.success(outcome.message);
        void navigate('/login');
        return;
      }

      setCreatedUserId(outcome.userId);
      if (selectedTab === 'email') {
        setContactEmail(formData.email || '');
      }
      setStep(2); // Next: Organization details (no Contact step per design)
      toast.success(outcome.message);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Account creation failed');
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const handleOrganizationSubmit = async () => {
    if (!createdUserId) {
      toast.error('User ID not found. Please start over.');
      return;
    }
    if (!companyName.trim()) {
      toast.error('Please enter company name');
      return;
    }
    if (!selectedState?.state || !selectedLga?.name) {
      toast.error('Please select state and LGA');
      return;
    }
    if (!address.trim()) {
      toast.error('Please enter organization address');
      return;
    }
    if (!managerFirstName.trim() || !managerLastName.trim()) {
      toast.error('Please enter manager first and last name');
      return;
    }
    if (!managerEmail.trim() || !emailRegex.test(managerEmail)) {
      toast.error('Please enter a valid manager email');
      return;
    }
    if (!managerPhone.trim() || !validatePhoneNumber(managerPhone)) {
      toast.error(PHONE_NUMBER_INVALID_MESSAGE);
      return;
    }
    if (!managerRole) {
      toast.error('Please enter manager role');
      return;
    }

    try {
      setIsLoading(true);
      const loginEmail = (contactEmail || formData.email || '').trim();
      const payload: OrganizationProfilePayload = {
        companyType: ORGANIZATION_TYPE_MAP[organizationType || 'Business'],
        roleInOrganization: managerRole,
        contactEmail: loginEmail,
        companyEmail: loginEmail,
        companyName: companyName.trim(),
        firstName: managerFirstName.trim(),
        lastName: managerLastName.trim(),
        phoneNumber: managerPhone.trim(),
        stateId: Number(selectedState.stateId),
        lgaId: Number(selectedLga.lgaId),
        companyAddress: address.trim(),
        ...(cacNumber.trim() ? { cacNumber: cacNumber.trim() } : {}),
      };
      await createOrganizationProfile(
        {
          userId: createdUserId,
          businessCode: bsCd,
          userType: UserType.ORGANIZATION,
        },
        payload
      );
      toast.success('Organization profile created successfully.');
      setIsSuccess(true);

      void navigate('/login', { replace: true });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Onboarding failed');
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 1) {
      void handleCreateAccount();
    } else if (step === 2) {
      if (!companyName.trim()) {
        toast.error('Please enter company name');
        return;
      }
      if (!organizationType) {
        toast.error('Please select company type');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!selectedState?.state || !selectedLga?.name) {
        toast.error('Please select state and LGA');
        return;
      }
      if (!address.trim()) {
        toast.error('Please enter organization address');
        return;
      }
      setStep(4);
    } else if (step === 4) {
      if (!managerFirstName.trim() || !managerLastName.trim()) {
        toast.error('Please enter first and last name');
        return;
      }
      if (!managerEmail.trim() || !emailRegex.test(managerEmail)) {
        toast.error('Please enter a valid email address');
        return;
      }
      if (!managerPhone.trim() || !validatePhoneNumber(managerPhone)) {
        toast.error(PHONE_NUMBER_INVALID_MESSAGE);
        return;
      }
      if (!managerRole) {
        toast.error('Please select role within the organization');
        return;
      }
      setStep(5);
    } else if (step === 5) {
      void handleOrganizationSubmit();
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
            <h1 className="text-[32px] font-medium text-[#1E1E1E]">
              Welcome to NomaOS
            </h1>
            <p className="text-[16px] font-normal text-[#686868]">
              Your organization account has been created successfully. You can now sign in and access your dashboard.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => void navigate('/login')}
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
            <span className="text-[15px] font-normal text-[#686868]">
              Step {step} of 5
            </span>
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
                  Set up your login details. You will use these to sign in to NomaOS.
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
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Password</label>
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
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Confirm Password</label>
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
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Phone Number</label>
                    <div className="relative">
                      <img src={Phone_Icon} alt="phone" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type="tel"
                        name="phoneNumber"
                        placeholder="Enter phone number (e.g. 08012345678)"
                        value={formData.phoneNumber || ''}
                        onChange={handleChange}
                        onBlur={handlePhoneNumberBlur}
                        className={`w-full border rounded-[12px] p-[16px] pl-10 focus:outline-none ${phoneNumberTouched && phoneNumberError ? 'border-red-500' : 'border-[#E4E4E6] focus:border-green-500'
                          }`}
                      />
                      {phoneNumberTouched && phoneNumberError && (
                        <p className="text-[14px] text-red-600 mt-1">{PHONE_NUMBER_INVALID_MESSAGE}</p>
                      )}
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">4 digit or 6 digit PIN</label>
                    <div className="relative">
                      <img src={Password_Icon} alt="pin" className="absolute top-[18px] left-3 w-5 h-5" />
                      <input
                        type={showPhonePin ? 'text' : 'password'}
                        name="pin"
                        placeholder="Enter pin"
                        value={formData.pin || ''}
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
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Confirm PIN</label>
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
                  (selectedTab === 'email' && !isEmailValid) ||
                  (selectedTab === 'phone' && !isPhoneNumberValid)
                }
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingAccount ? (
                  <Loader2 className="animate-spin w-5 h-5" />
                ) : (
                  <>
                    Next <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Organization details
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Tell us about your organization. This helps us set things up correctly.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Company name *</label>
                  <input
                    type="text"
                    placeholder="Enter registered company name"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Company type *</label>
                  <select
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value as OrganizationType)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500 bg-white"
                  >
                    <option value="">Select</option>
                    {ORGANIZATION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">CAC ID (optional)</label>
                  <input
                    type="text"
                    placeholder="Enter CAC registration number"
                    value={cacNumber}
                    onChange={(e) => setCacNumber(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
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
                  Organization location
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Where is your organization based?
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="relative">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868] mb-2 block">State *</label>
                  <div
                    className="flex items-center justify-between border border-[#E4E4E6] bg-[#ffffff] rounded-[12px] p-[16px] cursor-pointer"
                    onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
                  >
                    <input
                      type="text"
                      value={selectedState?.state ?? ''}
                      readOnly
                      placeholder="Select"
                      className={`w-full bg-transparent focus:outline-none ${selectedState?.state ? 'text-[#1E1E1E]' : 'text-[#686868]'}`}
                    />
                    <ChevronDown className="text-[#686868]" size={20} />
                  </div>
                  {isStateDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                      <div className="sticky top-0 bg-white p-2 border-b border-[#E4E4E6]">
                        <div className="relative">
                          <input
                            type="text"
                            value={stateSearchTerm}
                            onChange={(e) => setStateSearchTerm(e.target.value)}
                            className="w-full py-2 pl-8 pr-4 text-sm border border-[#E4E4E6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Search states..."
                          />
                          <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-[#686868]" size={16} />
                        </div>
                      </div>
                      {filteredStates.map((st) => (
                        <div
                          key={st.stateId}
                          className="px-4 py-2 hover:bg-[#E6F5F0] cursor-pointer"
                          onClick={() => {
                            setSelectedState(st);
                            setIsStateDropdownOpen(false);
                            setStateSearchTerm('');
                          }}
                        >
                          {st.state}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868] mb-2 block">Local Government Area *</label>
                  <div
                    className="flex items-center justify-between border border-[#E4E4E6] bg-[#ffffff] rounded-[12px] p-[16px] cursor-pointer"
                    onClick={() => selectedState && setIsLgaDropdownOpen(!isLgaDropdownOpen)}
                  >
                    <input
                      type="text"
                      value={selectedLga?.name ?? ''}
                      readOnly
                      placeholder="Select"
                      className={`w-full bg-transparent focus:outline-none ${selectedLga?.name ? 'text-[#1E1E1E]' : 'text-[#686868]'}`}
                    />
                    <ChevronDown className="text-[#686868]" size={20} />
                  </div>
                  {isLgaDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                      <div className="sticky top-0 bg-white p-2 border-b border-[#E4E4E6]">
                        <input
                          type="text"
                          value={lgaSearchTerm}
                          onChange={(e) => setLgaSearchTerm(e.target.value)}
                          className="w-full py-2 pl-8 pr-4 text-sm border border-[#E4E4E6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="Search LGA..."
                        />
                      </div>
                      {filteredLgas.map((lga) => (
                        <div
                          key={lga.lgaId}
                          className="px-4 py-2 hover:bg-[#E6F5F0] cursor-pointer"
                          onClick={() => {
                            setSelectedLga(lga);
                            setIsLgaDropdownOpen(false);
                            setLgaSearchTerm('');
                          }}
                        >
                          {lga.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Company Address *</label>
                  <input
                    type="text"
                    placeholder="Street name, building, landmarks"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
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

          {step === 4 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Company representative
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Provide details of the person managing this organization on the platform.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <div className="flex-1 flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">First name *</label>
                    <input
                      type="text"
                      placeholder="Enter first name"
                      value={managerFirstName}
                      onChange={(e) => setManagerFirstName(e.target.value)}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                    />
                  </div>
                  <div className="flex-1 flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Last name *</label>
                    <input
                      type="text"
                      placeholder="Enter last name"
                      value={managerLastName}
                      onChange={(e) => setManagerLastName(e.target.value)}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Email address *</label>
                  <div className="relative">
                    <img src={Email_Icon} alt="email" className="absolute top-[18px] left-3 w-5 h-5" />
                    <input
                      type="email"
                      placeholder="example@company.com"
                      value={managerEmail}
                      onChange={(e) => setManagerEmail(e.target.value)}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none focus:border-green-500"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Phone number *</label>
                  <div className="relative">
                    <img src={Phone_Icon} alt="phone" className="absolute top-[18px] left-3 w-5 h-5" />
                    <input
                      type="tel"
                      placeholder="Enter phone number"
                      value={managerPhone}
                      onChange={(e) => setManagerPhone(sanitizePhoneNumber(e.target.value))}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none focus:border-green-500"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-[8px]">
                  <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Role within the Organization *</label>
                  <select
                    value={managerRole}
                    onChange={(e) => setManagerRole(e.target.value as ManagerRole)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500 bg-white"
                  >
                    <option value="">Select</option>
                    {MANAGER_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                {/* {managerRole === 'Other' && (
                  <div className="flex flex-col gap-[8px]">
                    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">Specify role *</label>
                    <input
                      type="text"
                      placeholder="Enter role"
                      value={managerRoleOther}
                      onChange={(e) => setManagerRoleOther(e.target.value)}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
                    />
                  </div>
                )} */}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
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

          {step === 5 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Review details
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Please review your organization information before submitting.
                </p>
              </div>

              <div className="flex flex-col gap-4 border border-[#EFEFF3] rounded-[16px] p-4">
                <div className="bg-[#fafafa] border-b border-[#EFEFF3] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[14px] font-medium text-[#686868]">Organization information</span>
                    <button type="button" onClick={() => handleEditSection(2)} className="text-[#059669] hover:underline flex items-center gap-1">
                      <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                      Edit
                    </button>
                  </div>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Name:</span> {companyName || '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Type:</span> {organizationType || '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">CAC ID:</span> {cacNumber || '—'}</p>
                </div>

                <div className="bg-[#fafafa]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[14px] font-medium text-[#686868]">Location and address</span>
                    <button type="button" onClick={() => handleEditSection(3)} className="text-[#059669] hover:underline flex items-center gap-1">
                      <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                      Edit
                    </button>
                  </div>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">State:</span> {selectedState?.state ?? '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">LGA:</span> {selectedLga?.name ?? '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Address:</span> {address || '—'}</p>
                </div>

                <div className="bg-[#fafafa]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[14px] font-medium text-[#686868]">Company representative</span>
                    <button type="button" onClick={() => handleEditSection(4)} className="text-[#059669] hover:underline flex items-center gap-1">
                      <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                      Edit
                    </button>
                  </div>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Full Name:</span> {[managerFirstName, managerLastName].filter(Boolean).join(' ') || '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Email address:</span> {managerEmail || '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Phone number:</span> {managerPhone || '—'}</p>
                  <p className="text-[14px] text-[#1e1e1e]"><span className="text-[#686868]">Role:</span> {managerRole}</p>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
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
              <button type="button" onClick={prevStep} className="text-[14px] text-[#686868] hover:underline">
                Go back
              </button>
            </>
          )}
        </div>

        {/* <div className="flex w-full gap-2 mt-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            onClick={prevStep}
            className="text-[14px] font-medium flex-1 h-[50px] border border-[#E4E4E6] text-[#686868] rounded-[16px] bg-white"
          >
            Back
          </motion.button>
        </div> */}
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

export default OrganizationOnboardingProcess;
