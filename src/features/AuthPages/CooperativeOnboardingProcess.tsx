/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, Search, ChevronDown } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Email_Icon,
  Phone_Icon,
  Password_Icon,
  Eye_Off_Icon,
  Eye_Open_Icon,
  Arrow_Right_Icon,
  //Verify_User_Icon,
  Edit_Icon,
} from "@/assets/images";
import { AuthWrapper } from "@/components/auth";
import { emailRegex, sanitizePhoneNumber, validatePhoneNumber } from "@/helperFunction/utils";
import { useAppDispatch } from "@/hooks";
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
  WardResponse,
  Wards,
} from "@/services/admin/agents/types";
import authApis from "@/services/auth/authApis";
import {
  CreateAccountPayloadTypes,
  CreateProfilePayloadTypes,
} from "@/services/auth/types";
import { sharedApis } from "@/services/shared";
import { setBusinessCode } from "@/states/slices/businessReducer";
import { interpretCreateAccountResponse } from "@/utils/createAccountFlow";

interface CooperativeOnboardingProcessProps {
  onGoBack?: () => void;
}

const CooperativeOnboardingProcess = ({ onGoBack }: CooperativeOnboardingProcessProps) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const bsCd = import.meta.env.VITE_BUSINESS_CODE;
  // const signage = searchParams.get("signage") || import.meta.env.VITE_SIGNAGE;

  dispatch(setBusinessCode(bsCd));
  //dispatch(setSignage(signage));

  // const [businessData, setBusinessData] = useState<any>(null);
  const [step, setStep] = useState(1);
  const [selectedTab, setSelectedTab] = useState("phone");
  //const [isRegistered, setIsRegistered] = useState(false);

  const [showPhonePin, setShowPhonePin] = useState(false);
  const [showConfirmPhonePin, setShowConfirmPhonePin] = useState(false);
  const [showEmailPin, setShowEmailPin] = useState(false);
  const [showConfirmEmailPin, setShowConfirmEmailPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  //const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  //const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdUserId, setCreatedUserId] = useState<string>("");
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);

  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();

  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [wardSearchTerm, setWardSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const userId = searchParams.get("pre");
  const orgCode = searchParams.get("orgCode");
  const [formData, setFormData] = useState<CreateAccountPayloadTypes>({
    phoneNumber: "",
    email: "",
    pin: "",
    password: "",
  });
  const [confirmPin, setConfirmPin] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailError, setEmailError] = useState(false);
  const [phoneNumberError, setPhoneNumberError] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneNumberTouched, setPhoneNumberTouched] = useState(false);

  const [UpdateProfileFormData, setUpdateProfileFormData] =
    useState<CreateProfilePayloadTypes>({
      phoneNumber: "",
      email: "",
      createdOn: "",
      createdBy: "",
      dateModified: "",
      modifiedBy: "",
      firstName: "",
      fullName: "",
      middleName: "",
      lastName: "",
      location: "",
      state: "",
      lga: "",
      ward: "",
      gender: "",
      dateOfBirth: "",
      bvn: "",
      nin: "",
      farmerCategory: "",
      yearsInAgric: 0,
      highestLevelOfEducation: "",
      valueChainDto: [
        {
          valueChainType: "",
          items: ["", ""],
        },
        {
          valueChainType: "",
          items: ["", ""],
        },
      ],
      onboardedByUserId: "",
      id: "",
    });

  // Validation computed values (only for button disable, not for showing errors)
  const isEmailValid = emailRegex.test(formData.email || "");
  const isPhoneNumberValid = validatePhoneNumber(formData.phoneNumber || "");

  const getStates = async () => {
    if (!bsCd) return;
    try {
      const response: StatesResponse = await sharedApis.getStates({ businessCode: bsCd });
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getStates();
  }, []);

  const filteredStates = states.length
    ? states.filter((state: States) =>
      state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
    )
    : [];

  const filteredLgas = cities.length
    ? cities.filter((lga: Cities) =>
      lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
    )
    : [];

  const filteredWards = wards.length
    ? wards.filter((ward: Wards) =>
      ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
    )
    : [];

  const getWards = async () => {
    if (!bsCd || !selectedLga?.lgaId) return;
    try {
      const response: WardResponse = await sharedApis.getWards({
        lgaId: Number(selectedLga.lgaId),
        businessCode: bsCd,
      });
      setWards(response.data);
    } catch (error) {
      console.error("Error fetching wards:", error);
    }
  };

  useEffect(() => {
    if (selectedLga) {
      getWards();
    }
  }, [selectedLga]);

  const getCities = async () => {
    if (!bsCd || !selectedState?.stateId) return;
    try {
      const response: CitiesResponse = await sharedApis.getCities({
        stateId: Number(selectedState.stateId),
        businessCode: bsCd,
      });
      setCities(response.data);
    } catch (error) {
      console.error("Error fetching cities:", error);
    }
  };

  useEffect(() => {
    if (selectedState) {
      getCities();
    }
  }, [selectedState]);

  // // Load business details
  // const getBusinessCode = useCallback(async () => {
  //   if (!bsCd) return;
  //   try {
  //     const response = await authApis.loadBusiness({
  //       businessCode: bsCd,
  //       signage,
  //     });
  //     setBusinessData(response);
  //     const data = response?.data;
  //     dispatch(setBusinessName(data?.businessName));
  //     dispatch(setBusinessCode(data?.businessCode));
  //     dispatch(setBusinessLogo(data?.businessLogo));
  //     dispatch(setBusinessWebsite(data?.website));
  //   } catch {
  //     toast.error("Failed to fetch business data");
  //   }
  // }, [bsCd, signage]);

  // useEffect(() => {
  //   getBusinessCode();
  // }, [getBusinessCode]);

  // ---------- Value chain logic ----------
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const nextValue = name === "phoneNumber" ? sanitizePhoneNumber(value) : value;
    setFormData({ ...formData, [name]: nextValue });
  };

  const handleUpdateProfileChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const nextValue = name === "phoneNumber" ? sanitizePhoneNumber(value) : value;
    setUpdateProfileFormData({ ...UpdateProfileFormData, [name]: nextValue });
  };

  // Handle PIN input (for phone registration)
  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    // Only allow digits and limit to 6 digits
    if (/^\d{0,6}$/.test(value)) {
      setFormData({ ...formData, pin: value });
    }
  };

  // Handle confirm PIN input (for phone registration)
  const handleConfirmPinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    // test to Only allow digits and limit to 6 digits
    if (/^\d{0,6}$/.test(value)) {
      setConfirmPin(value);
    }
  };

  // Handle Password input (for email registration)
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData({ ...formData, password: value });
  };

  // Handle confirm Password input (for email registration)
  const handleConfirmPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { value } = e.target;
    setConfirmPassword(value);
  };

  // Handle tab switch 
  const handleTabSwitch = (tab: string) => {
    if (tab === "email") {
      setFormData((prev) => ({
        ...prev,
        phoneNumber: "",
        pin: "",
      }));
      setConfirmPin("");
      setPhoneNumberError(false);
      setPhoneNumberTouched(false);
    } else {
      setFormData((prev) => ({
        ...prev,
        email: "",
        password: "",
      }));
      setConfirmPassword("");
      setEmailError(false);
      setEmailTouched(false);
    }
    setSelectedTab(tab);
  };

  // Handle email blur validation
  const handleEmailBlur = () => {
    setEmailTouched(true);
    const isValid = emailRegex.test(formData.email || "");
    setEmailError(!isValid);
    if (!isValid && formData.email) {
      toast.error("Please enter a valid email address");
    }
  };

  // Handle phone number blur validation
  const handlePhoneNumberBlur = () => {
    setPhoneNumberTouched(true);
    const isValid = validatePhoneNumber(formData.phoneNumber || "");
    setPhoneNumberError(!isValid);
    if (!isValid && formData.phoneNumber) {
      toast.error("Please enter a valid phone number (11 digits)");
    }
  };

  // Edit handlers for review step
  // const handleEditAccountInfo = () => {
  //   setStep(1);
  // };

  const handleEditPersonalInfo = () => {
    setStep(2);
  };

  const handleEditCoverageArea = () => {
    setStep(3);
  };

  //Submit (Create Profile handler)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!createdUserId) {
      toast.error("User ID not found. Please start over.");
      return;
    }

    const profilePhoneNumber = UpdateProfileFormData.phoneNumber || formData.phoneNumber || "";
    if (!validatePhoneNumber(profilePhoneNumber)) {
      toast.error("Please enter a valid phone number (11 digits)");
      return;
    }

    try {
      setIsLoading(true);
      const params = {
        userType: 'Cooperative',
        userId: createdUserId,
        businessCode: bsCd,
      };

      const fullName = [
        UpdateProfileFormData.firstName,
        UpdateProfileFormData.middleName,
        UpdateProfileFormData.lastName,
      ]
        .filter(Boolean)
        .join(" ");

      const payload: any = {
        onboardedByUserId: userId || "",
        id: createdUserId,
        phoneNumber: profilePhoneNumber,
        email: UpdateProfileFormData.email || "",
        createdOn: new Date().toISOString(),
        createdBy: createdUserId,
        dateModified: new Date().toISOString(),
        modifiedBy: createdUserId,
        firstName: UpdateProfileFormData.firstName || "",
        fullName: fullName.trim() || "",
        middleName: UpdateProfileFormData.middleName || "",
        lastName: UpdateProfileFormData.lastName || "",
        location: UpdateProfileFormData.location || "",
        state: UpdateProfileFormData.state || "",
        lga: UpdateProfileFormData.lga || "",
        ward: UpdateProfileFormData.ward || "",
        gender: UpdateProfileFormData.gender || "",
        dateOfBirth: UpdateProfileFormData.dateOfBirth || "",
        bvn: UpdateProfileFormData.bvn || "",
        nin: UpdateProfileFormData.nin || "",
        farmerCategory: "",
        yearsInAgric: UpdateProfileFormData.yearsInAgric || 0,
        highestLevelOfEducation: "",
        valueChainDto: [],
      };

      const response = await authApis.CreateProfile(params, payload);
      toast.success(response.message || "Profile created successfully");
      setIsSuccess(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Profile creation failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle account creation (Step 1 - Create Account)
  const handleCreateAccount = async () => {
    if (selectedTab === "email") {
      // Validate email fields
      if (!formData.email) {
        toast.error("Please enter your email address");
        return;
      }
      if (!isEmailValid) {
        toast.error("Please enter a valid email address");
        return;
      }
      if (!formData.email) {
        toast.error("Please enter your email address");
        return;
      }
      if (!formData.password) {
        toast.error("Please enter a password");
        return;
      }
      if (formData.password.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
      }
      if (formData.password !== confirmPassword) {
        toast.error("Passwords do not match");
        return;
      }
    } else {
      // Validate phone fields
      if (!formData.phoneNumber) {
        toast.error("Please enter your phone number");
        return;
      }
      if (!isPhoneNumberValid) {
        toast.error("Please enter a valid phone number (11 digits)");
        return;
      }
      if (!formData.pin) {
        toast.error("Please enter a PIN");
        return;
      }
      if (formData.pin.length < 4 || formData.pin.length > 6) {
        toast.error("PIN must be between 4 and 6 digits");
        return;
      }
      if (formData.pin !== confirmPin) {
        toast.error("PINs do not match");
        return;
      }
    }

    try {
      setIsCreatingAccount(true);
      const params = {
        userType: 'Cooperative',
        businessCode: bsCd,
      };

      const payload: CreateAccountPayloadTypes = {};

      if (selectedTab === "email") {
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
        void navigate("/login");
        return;
      }

      setCreatedUserId(outcome.userId);
      setStep(2); // move to step 2 - Tell us about yourself
      toast.success(outcome.message);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Account creation failed");
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const nextStep = () => {
    if (step === 1) {
      // handle account creation
      handleCreateAccount();
    } else if (step === 2) {
      if (
        !UpdateProfileFormData.firstName ||
        !UpdateProfileFormData.lastName ||
        !UpdateProfileFormData.phoneNumber ||
        !validatePhoneNumber(UpdateProfileFormData.phoneNumber) ||
        !UpdateProfileFormData.gender ||
        !UpdateProfileFormData.dateOfBirth
      ) {
        toast.error("Please complete your personal information with a valid phone number");
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (
        !UpdateProfileFormData.state ||
        !UpdateProfileFormData.lga ||
        !UpdateProfileFormData.ward ||
        !UpdateProfileFormData.location
      ) {
        toast.error("Please complete your coverage area");
        return;
      }
      setStep(4);
    } else if (step === 4) {
      setStep(5);
    }
  };

  // Go back to the previous step
  const prevStep = () => {
    if (step === 1 && onGoBack) {
      onGoBack();
    } else {
      setStep((prev) => Math.max(prev - 1, 1));
    }
  };

  // Verify the OTP
  // const handleVerifyOtp = async () => {
  //   const otpValue = otp.join("");
  //   if (otpValue.length !== 6) {
  //     toast.error("Please enter complete OTP");
  //     return;
  //   }

  //   if (!createdUserId) {
  //     toast.error("User ID not found. Please start over.");
  //     return;
  //   }

  //   try {
  //     setIsLoading(true);
  //     const payload = {
  //       code: otpValue,
  //       userId: createdUserId,
  //       purpose: 0, // 1 = account verification
  //     };

  //     const response = await authApis.VerifyOtp(payload);
  //     setIsOtpVerified(true);
  //     toast.success(response?.message || "OTP verified successfully");
  //     setTimeout(() => {
  //       setStep(3);
  //     }, 500);
  //   } catch (error: any) {
  //     toast.error(error.response?.data?.message || "OTP verification failed");
  //     setIsOtpVerified(false);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  // Resend OTP
  // const handleResendOtp = async () => {
  //   if (!createdUserId) {
  //     toast.error("User ID not found. Please start over.");
  //     return;
  //   }

  //   try {
  //     setIsLoading(true);
  //     const payload = {
  //       otpTarget: selectedTab === "email" ? 0 : 1, // 0 = email, 1 = phone
  //       userId: createdUserId,
  //       purpose: 2, // 2 = agent account verification
  //     };

  //     const response = await authApis.ResendOtp(payload);
  //     toast.success(response?.message || "OTP resent successfully");
  //     setOtp(["", "", "", "", "", ""]);
  //   } catch (error: any) {
  //     toast.error(error.response?.data?.message || "Failed to resend OTP");
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  // OTP input
  // const OtpInput = ({
  //   value,
  //   onChange,
  // }: {
  //   value: string[];
  //   onChange: (val: string[]) => void;
  // }) => {
  //   const handleChange = (index: number, val: string) => {
  //     if (!/^\d?$/.test(val)) return;
  //     const newValue = [...value];
  //     newValue[index] = val;
  //     onChange(newValue);

  //     if (val && index < 5) {
  //       const nextInput = document.querySelector(
  //         `input[data-otp-index="${index + 1}"]`
  //       ) as HTMLInputElement;
  //       nextInput?.focus();
  //     }
  //   };

  //   const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
  //     if (e.key === "Backspace" && !value[index] && index > 0) {
  //       const prevInput = document.querySelector(
  //         `input[data-otp-index="${index - 1}"]`
  //       ) as HTMLInputElement;
  //       prevInput?.focus();
  //     }
  //   };

  // return (
  //     <div className="flex gap-2 justify-between">
  //       {value.map((digit, i) => (
  //         <input
  //           key={i}
  //           data-otp-index={i}
  //           value={digit}
  //           onChange={(e) => handleChange(i, e.target.value)}
  //           onKeyDown={(e) => handleKeyDown(i, e)}
  //           onFocus={(e) => e.target.select()}
  //           maxLength={1}
  //           inputMode="numeric"
  //           className="w-[54px] h-[48px] p-[16px] border border-[#E4E4E6] rounded-[12px] text-center text-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
  //         />
  //       ))}
  //     </div>
  //   );
  // };

  // Success page
  if (isSuccess) {
    return (
      <AuthWrapper
      // businessLogo={businessData?.data?.businessLogo}
      // businessName={businessData?.data?.businessName}
      >
        <div className="w-full max-w-md flex flex-col gap-[32px] items-center text-center">
          <div className="w-16 h-16 bg-[#059669] rounded-[16px] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-white" />
          </div>
          <div className="flex flex-col gap-[8px]">
            <h1 className="text-[32px] font-medium text-[#1E1E1E]">
              Welcome to NomaOS
            </h1>
            <p className="text-[16px] font-normal text-[#686868]">
              Your agent account has been created successfully. You can now
              access farmers in your coverage area and manage your operations.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            onClick={() => navigate("/login")}
            className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)]"
          >
            Go to sign in
          </motion.button>
        </div>
      </AuthWrapper>
    );
  }

  // Agent form
  return (
    <AuthWrapper
    // businessLogo={businessData?.data?.businessLogo}
    // businessName={businessData?.data?.businessName}
    >
      <div className="w-full max-w-md flex flex-col gap-[16px]">
        {/* Step Indicator */}
        <div className="flex items-center gap-2">
          <div className="bg-[#ffffff] w-[92px] h-[28px] flex items-center justify-center border border-[#e5e5e5] rounded-full">
            <span className="text-[15px] font-normal text-[#686868]">
              Step {step} of 4
            </span>
          </div>
        </div>

        {/* FORM STEPS */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-[24px]">
          {step === 1 && (
            // <>
            // {isRegistered ? (
            //   <>
            //     <div className="flex flex-col gap-[8px] items-start text-left">
            //       <div className="w-full mb-4">
            //         <img src={Verify_User_Icon} alt="verify" className="" />
            //       </div>
            //       <h1 className="text-[32px] font-medium text-[#1E1E1E]">
            //         Verify your contact details
            //       </h1>
            //       <p className="text-[16px] font-normal text-[#686868]">
            //         Enter the 6 digit code sent to your{" "}
            //         {formData.email ? "email" : "phone number"}
            //       </p>
            //     </div>

            //     <OtpInput value={otp} onChange={setOtp} />

            //     <motion.button
            //       whileHover={{ scale: 1.05 }}
            //       type="button"
            //       onClick={handleVerifyOtp}
            //       disabled={isLoading}
            //       className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] disabled:opacity-50 disabled:cursor-not-allowed"
            //     >
            //       {isLoading ? (
            //         <Loader2 className="animate-spin w-5 h-5 mx-auto" />
            //       ) : (
            //         "Verify and continue"
            //       )}
            //     </motion.button>

            //     <div className="flex flex-col gap-2 items-center">
            //       <button
            //         type="button"
            //         onClick={handleResendOtp}
            //         disabled={isLoading}
            //         className="text-[14px] font-normal text-[#059669] text-center disabled:opacity-50 disabled:cursor-not-allowed"
            //       >
            //         Resend OTP
            //       </button>
            //       <button
            //         type="button"
            //         className="text-[14px] font-normal text-[#059669] text-center"
            //       >
            //         {formData.email ? "Change email" : "Change phone number"}
            //       </button>
            //     </div>
            //   </>
            // ) : (
            //   <>
            //     <div className="flex flex-col gap-[8px] items-start">
            //       <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
            //         Create your account
            //       </h1>
            //       <p className="text-[16px] font-normal text-left w-full text-[#686868]">
            //         Set up your login details. You will use these to sign in
            //         to NomaOS.
            //       </p>
            //     </div>

            //     <div className="flex bg-[#f7f7f7] border border-[#E9E9E9] rounded-[12px] p-[4px]">
            //       <button
            //         type="button"
            //         onClick={() => handleTabSwitch("phone")}
            //         className={`flex-1 py-2 text-center rounded-[10px] transition ${
            //           selectedTab === "phone"
            //             ? "bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
            //             : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
            //         }`}
            //       >
            //         Phone Number
            //       </button>
            //       <button
            //         type="button"
            //         onClick={() => handleTabSwitch("email")}
            //         className={`flex-1 py-2 text-center rounded-[10px] transition ${
            //           selectedTab === "email"
            //             ? "bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
            //             : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
            //         }`}
            //       >
            //         Email Address
            //       </button>
            //   </div>

            //   {selectedTab === "email" ? (
            //     <>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="email"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //             Email Address
            //           </label>
            //           <div className="relative">
            //             <img
            //               src={Email_Icon}
            //               alt="email"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //         type="email"
            //               name="email"
            //               placeholder="Enter email address"
            //               value={formData.email || ""}
            //         onChange={handleChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //         required
            //       />
            //           </div>
            //         </div>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="password"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //             Password
            //           </label>
            //           <div className="relative">
            //             <img
            //               src={Password_Icon}
            //               alt="password"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //               type={showEmailPin ? "text" : "password"}
            //               name="password"
            //               placeholder="Enter password"
            //               value={formData.password || ""}
            //               onChange={handlePasswordChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //             />
            //             <button
            //               type="button"
            //               className="absolute right-3 top-[18px]"
            //               onClick={() => setShowEmailPin(!showEmailPin)}
            //             >
            //               {showEmailPin ? (
            //                 <img
            //                   src={Eye_Off_Icon}
            //                   alt="eye-off"
            //                   className="w-5 h-5"
            //                 />
            //               ) : (
            //                 <img
            //                   src={Eye_Open_Icon}
            //                   alt="eye-open"
            //                   className="w-5 h-5"
            //                 />
            //               )}
            //             </button>
            //           </div>
            //         </div>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="confirmPassword"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //             Confirm Password
            //           </label>
            //           <div className="relative">
            //             <img
            //               src={Password_Icon}
            //               alt="password"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //               type={showConfirmEmailPin ? "text" : "password"}
            //               name="confirmPassword"
            //               placeholder="Confirm password"
            //               value={confirmPassword}
            //               onChange={handleConfirmPasswordChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //             />
            //             <button
            //               type="button"
            //               className="absolute right-3 top-[18px]"
            //               onClick={() =>
            //                 setShowConfirmEmailPin(!showConfirmEmailPin)
            //               }
            //             >
            //               {showConfirmEmailPin ? (
            //                 <img
            //                   src={Eye_Off_Icon}
            //                   alt="eye-off"
            //                   className="w-5 h-5"
            //                 />
            //               ) : (
            //                 <img
            //                   src={Eye_Open_Icon}
            //                   alt="eye-open"
            //                   className="w-5 h-5"
            //                 />
            //               )}
            //             </button>
            //           </div>
            //         </div>
            //     </>
            //   ) : (
            //     <>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="phoneNumber"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //             Phone Number
            //           </label>
            //           <div className="relative">
            //             <img
            //               src={Phone_Icon}
            //               alt="phone"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //         type="tel"
            //               name="phoneNumber"
            //               placeholder="Enter phone number (e.g. 08012345678)"
            //               value={formData.phoneNumber || ""}
            //         onChange={handleChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //         required
            //       />
            //           </div>
            //         </div>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="password"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //             4 digit or 6 digit PIN
            //       </label>
            //           <div className="relative">
            //             <img
            //               src={Password_Icon}
            //               alt="pin"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //               type={showPhonePin ? "number" : "password"}
            //               name="pin"
            //               placeholder="Enter pin"
            //         value={formData.pin || ""}
            //               onChange={handlePinChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //             />
            //             <button
            //               type="button"
            //               className="absolute right-3 top-[18px]"
            //               onClick={() => setShowPhonePin(!showPhonePin)}
            //             >
            //               {showPhonePin ? (
            //                 <img
            //                   src={Eye_Off_Icon}
            //                   alt="eye-off"
            //                   className="w-5 h-5"
            //                 />
            //               ) : (
            //                 <img
            //                   src={Eye_Open_Icon}
            //                   alt="eye-open"
            //                   className="w-5 h-5"
            //                 />
            //               )}
            //             </button>
            //           </div>
            //         </div>
            //         <div className="relative flex flex-col gap-[8px]">
            //           <label
            //             htmlFor="confirmPin"
            //             className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
            //           >
            //         Confirm PIN
            //       </label>
            //           <div className="relative">
            //             <img
            //               src={Password_Icon}
            //               alt="pin"
            //               className="absolute top-[18px] left-3 w-5 h-5"
            //             />
            //             <input
            //               type={showConfirmPhonePin ? "number" : "password"}
            //               name="confirmPin"
            //               placeholder="Confirm pin"
            //               value={confirmPin}
            //               onChange={handleConfirmPinChange}
            //               className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
            //             />
            //             <button
            //               type="button"
            //               className="absolute right-3 top-[18px]"
            //               onClick={() =>
            //                 setShowConfirmPhonePin(!showConfirmPhonePin)
            //               }
            //             >
            //               {showConfirmPhonePin ? (
            //                 <img
            //                   src={Eye_Off_Icon}
            //                   alt="eye-off"
            //                   className="w-5 h-5"
            //                 />
            //               ) : (
            //                 <img
            //                   src={Eye_Open_Icon}
            //                   alt="eye-open"
            //                   className="w-5 h-5"
            //                 />
            //               )}
            //             </button>
            //           </div>
            //         </div>
            //     </>
            //   )}

            //     <motion.button
            //       whileHover={{ scale: 1.05 }}
            //     type="button"
            //     onClick={nextStep}
            //       disabled={isCreatingAccount}
            //       className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            //     >
            //       {isCreatingAccount ? (
            //         <Loader2 className="animate-spin w-5 h-5" />
            //       ) : (
            //         <>
            //           Next{" "}
            //           <img
            //             src={Arrow_Right_Icon}
            //             alt="arrow-right"
            //             className="w-4 h-4"
            //           />
            //         </>
            //       )}
            //     </motion.button>
            //   </>
            // )}
            // </>
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Create your account
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Set up your login details. You will use these to sign in to
                  NomaOS.
                </p>
              </div>

              <div className="flex bg-[#f7f7f7] border border-[#E9E9E9] rounded-[12px] p-[4px]">
                <button
                  type="button"
                  onClick={() => handleTabSwitch("phone")}
                  className={`flex-1 py-2 text-center rounded-[10px] transition ${selectedTab === "phone"
                    ? "bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
                    : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
                    }`}
                >
                  Phone Number
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch("email")}
                  className={`flex-1 py-2 text-center rounded-[10px] transition ${selectedTab === "email"
                    ? "bg-white border border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
                    : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
                    }`}
                >
                  Email Address
                </button>
              </div>

              {selectedTab === "email" ? (
                <>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="email"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <img
                        src={Email_Icon}
                        alt="email"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type="email"
                        name="email"
                        placeholder="Enter email address"
                        value={formData.email || ""}
                        onChange={handleChange}
                        onBlur={handleEmailBlur}
                        className={`w-full border rounded-[12px] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 ${emailTouched && emailError
                          ? "border-red-500 focus:border-red-500"
                          : "border-[#E4E4E6] focus:border-green-500"
                          }`}

                      />
                      {emailTouched && emailError && (
                        <p className="text-[14px] text-red-600 mt-1">
                          Please enter a valid email address
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="password"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <img
                        src={Password_Icon}
                        alt="password"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type={showEmailPin ? "text" : "password"}
                        name="password"
                        placeholder="Enter password"
                        value={formData.password || ""}
                        onChange={handlePasswordChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowEmailPin(!showEmailPin)}
                      >
                        {showEmailPin ? (
                          <img
                            src={Eye_Off_Icon}
                            alt="eye-off"
                            className="w-5 h-5"
                          />
                        ) : (
                          <img
                            src={Eye_Open_Icon}
                            alt="eye-open"
                            className="w-5 h-5"
                          />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="confirmPassword"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <img
                        src={Password_Icon}
                        alt="password"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type={showConfirmEmailPin ? "text" : "password"}
                        name="confirmPassword"
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={handleConfirmPasswordChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() =>
                          setShowConfirmEmailPin(!showConfirmEmailPin)
                        }
                      >
                        {showConfirmEmailPin ? (
                          <img
                            src={Eye_Off_Icon}
                            alt="eye-off"
                            className="w-5 h-5"
                          />
                        ) : (
                          <img
                            src={Eye_Open_Icon}
                            alt="eye-open"
                            className="w-5 h-5"
                          />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="phoneNumber"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      Phone Number
                    </label>
                    <div className="relative">
                      <img
                        src={Phone_Icon}
                        alt="phone"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type="tel"
                        name="phoneNumber"
                        placeholder="Enter phone number (e.g. 08012345678)"
                        value={formData.phoneNumber || ""}
                        onChange={handleChange}
                        onBlur={handlePhoneNumberBlur}
                        className={`w-full border rounded-[12px] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 ${phoneNumberTouched && phoneNumberError
                          ? "border-red-500 focus:border-red-500"
                          : "border-[#E4E4E6] focus:border-green-500"
                          }`}

                      />
                      {phoneNumberTouched && phoneNumberError && (
                        <p className="text-[14px] text-red-600 mt-1">
                          Please enter a valid phone number (11 digits)
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="password"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      4 digit or 6 digit PIN
                    </label>
                    <div className="relative">
                      <img
                        src={Password_Icon}
                        alt="pin"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type={showPhonePin ? "number" : "password"}
                        name="pin"
                        placeholder="Enter pin"
                        value={formData.pin || ""}
                        onChange={handlePinChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() => setShowPhonePin(!showPhonePin)}
                      >
                        {showPhonePin ? (
                          <img
                            src={Eye_Off_Icon}
                            alt="eye-off"
                            className="w-5 h-5"
                          />
                        ) : (
                          <img
                            src={Eye_Open_Icon}
                            alt="eye-open"
                            className="w-5 h-5"
                          />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="relative flex flex-col gap-[8px]">
                    <label
                      htmlFor="confirmPin"
                      className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                    >
                      Confirm PIN
                    </label>
                    <div className="relative">
                      <img
                        src={Password_Icon}
                        alt="pin"
                        className="absolute top-[18px] left-3 w-5 h-5"
                      />
                      <input
                        type={showConfirmPhonePin ? "number" : "password"}
                        name="confirmPin"
                        placeholder="Confirm pin"
                        value={confirmPin}
                        onChange={handleConfirmPinChange}
                        className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 pr-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-[18px]"
                        onClick={() =>
                          setShowConfirmPhonePin(!showConfirmPhonePin)
                        }
                      >
                        {showConfirmPhonePin ? (
                          <img
                            src={Eye_Off_Icon}
                            alt="eye-off"
                            className="w-5 h-5"
                          />
                        ) : (
                          <img
                            src={Eye_Open_Icon}
                            alt="eye-open"
                            className="w-5 h-5"
                          />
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
                disabled={isCreatingAccount || (selectedTab === "email" && !isEmailValid) || (selectedTab === "phone" && !isPhoneNumberValid)}
                className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingAccount ? (
                  <Loader2 className="animate-spin w-5 h-5" />
                ) : (
                  <>
                    Next{" "}
                    <img
                      src={Arrow_Right_Icon}
                      alt="arrow-right"
                      className="w-4 h-4"
                    />
                  </>
                )}

              </motion.button>

            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Tell us about yourself
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  This information helps us verify your account and personalize
                  your experience
                </p>
              </div>

              <div className="flex flex-col gap-4 w-full">
                {(userId || orgCode) && (
                  <InputField
                    label="Organization Code"
                    name="organizationCode"
                    value={orgCode || ""}
                    readOnly
                    disabled
                  />
                )}
                {/* <SelectField
                    label="Alias"
                    name="alias"
                    options={["Mr", "Mrs", "Miss"]}
                    onChange={handleChange}
                /> */}

                <div className="flex w-full gap-2">
                  <InputField
                    label="First Name"
                    name="firstName"
                    placeholder="Enter first name"
                    onChange={handleUpdateProfileChange}
                    className="w-full"
                    value={UpdateProfileFormData.firstName || ""}
                  />
                  <InputField
                    label="Last Name"
                    name="lastName"
                    placeholder="Enter last name"
                    onChange={handleUpdateProfileChange}
                    className="w-full"
                    value={UpdateProfileFormData.lastName || ""}
                  />
                </div>

                <InputField
                  label="Middle Name"
                  name="middleName"
                  placeholder="Enter middle name"
                  onChange={handleUpdateProfileChange}
                  value={UpdateProfileFormData.middleName || ""}
                />

                <InputField
                  label="Phone Number"
                  name="phoneNumber"
                  type="tel"
                  placeholder="Enter phone number"

                  onChange={handleUpdateProfileChange}

                  value={UpdateProfileFormData.phoneNumber || ""}
                />

                <div className="flex w-full gap-2">
                  <SelectField
                    label="Gender"
                    name="gender"
                    options={["Male", "Female"]}
                    onChange={handleUpdateProfileChange}
                    value={UpdateProfileFormData.gender || ""}
                  />
                  <InputField
                    label="Date of Birth"
                    name="dateOfBirth"
                    type="date"
                    onChange={handleUpdateProfileChange}
                    value={UpdateProfileFormData.dateOfBirth || ""}
                  />

                </div>
              </div>

              <div className="flex w-full">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={nextStep}
                  type="button"
                  className="text-[14px] w-full font-medium px-6 h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2"
                >
                  Continue{" "}
                  <img
                    src={Arrow_Right_Icon}
                    alt="arrow-right"
                    className="w-4 h-4"
                  />
                </motion.button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Your coverage area
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Tell us where you operate as an agent. This helps NomaOS
                  connect you with farmers and cooperatives in your region.
                </p>
              </div>

              <div className="relative">
                <label
                  htmlFor="state"
                  className="text-[16px] leading-[21.12px] font-regular text-[#686868] mb-2 block"
                >
                  State
                </label>
                <div
                  className="flex items-center justify-between border border-[#E4E4E6] bg-[#ffffff] rounded-[12px] p-[16px] cursor-pointer"
                  onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
                >
                  <input
                    type="text"
                    id="state"
                    name="state"
                    value={selectedState?.state ? selectedState.state : ""}
                    className={`w-full bg-transparent focus:outline-none ${selectedState?.state ? "text-[#1E1E1E]" : "text-[#686868]"
                      }`}
                    placeholder="Select"
                    readOnly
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
                          className="w-full py-2 pl-8 pr-4 text-sm border border-[#E4E4E6] bg-transparent rounded-[12px] focus:outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="Search states..."
                        />
                        <Search
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 text-[#686868]"
                          size={16}
                        />
                      </div>
                    </div>
                    {filteredStates.map((st) => (
                      <div
                        key={st.state}
                        className="px-4 py-2 hover:bg-[#f7f7f7] cursor-pointer"
                        onClick={() => {
                          setSelectedState(st);
                          setUpdateProfileFormData((prev) => ({
                            ...prev,
                            state: st.state,
                          }));
                          setIsStateDropdownOpen(false);
                          setStateSearchTerm("");
                        }}
                      >
                        {st.state}
                      </div>
                    ))}
                    {filteredStates.length === 0 && (
                      <div className="px-4 py-2 text-[#686868]">
                        No state found
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <label
                    htmlFor="lga"
                    className="text-[16px] leading-[21.12px] font-regular text-[#686868] mb-2 block"
                  >
                    LGA
                  </label>
                  <div
                    className="flex items-center justify-between border border-[#E4E4E6] bg-[#ffffff] rounded-[12px] p-[16px] cursor-pointer"
                    onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
                  >
                    <input
                      type="text"
                      id="lga"
                      name="lga"
                      value={selectedLga?.name ? selectedLga.name : ""}
                      className={`w-full bg-transparent focus:outline-none ${selectedLga?.name ? "text-[#1E1E1E]" : "text-[#686868]"
                        }`}
                      placeholder="Select"
                      readOnly
                    />
                    <ChevronDown className="text-[#686868]" size={20} />
                  </div>

                  {isLgaDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                      <div className="sticky top-0 bg-white p-2 border-b border-[#E4E4E6]">
                        <div className="relative">
                          <input
                            type="text"
                            value={lgaSearchTerm}
                            onChange={(e) => setLgaSearchTerm(e.target.value)}
                            className="w-full py-2 pl-8 pr-4 text-sm border border-[#E4E4E6] bg-transparent rounded-[12px] focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Search lga..."
                          />
                          <Search
                            className="absolute left-2 top-1/2 transform -translate-y-1/2 text-[#686868]"
                            size={16}
                          />
                        </div>
                      </div>
                      {filteredLgas.map((lga) => (
                        <div
                          key={lga.name}
                          className="px-4 py-2 hover:bg-[#f7f7f7] cursor-pointer"
                          onClick={() => {
                            setSelectedLga(lga);
                            setUpdateProfileFormData((prev) => ({
                              ...prev,
                              lga: lga.name,
                            }));
                            setIsLgaDropdownOpen(false);
                            setLgaSearchTerm("");
                          }}
                        >
                          {lga.name}
                        </div>
                      ))}
                      {filteredLgas.length === 0 && (
                        <div className="px-4 py-2 text-[#686868]">
                          No lga found
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <label
                    htmlFor="ward"
                    className="text-[16px] leading-[21.12px] font-regular text-[#686868] mb-2 block"
                  >
                    Ward
                  </label>
                  <div
                    className="flex items-center justify-between border border-[#E4E4E6] bg-[#ffffff] rounded-[12px] p-[16px] cursor-pointer"
                    onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
                  >
                    <input
                      type="text"
                      id="ward"
                      name="ward"
                      value={selectedWard?.name ? selectedWard.name : ""}
                      className={`w-full bg-transparent focus:outline-none ${selectedWard?.name ? "text-[#1E1E1E]" : "text-[#686868]"
                        }`}
                      placeholder="Select"
                      readOnly
                    />
                    <ChevronDown className="text-[#686868]" size={20} />
                  </div>

                  {isWardDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                      <div className="sticky top-0 bg-white p-2 border-b border-[#E4E4E6]">
                        <div className="relative">
                          <input
                            type="text"
                            value={wardSearchTerm}
                            onChange={(e) => setWardSearchTerm(e.target.value)}
                            className="w-full py-2 pl-8 pr-4 text-sm border border-[#E4E4E6] bg-transparent rounded-[12px] focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Search ward..."
                          />
                          <Search
                            className="absolute left-2 top-1/2 transform -translate-y-1/2 text-[#686868]"
                            size={16}
                          />
                        </div>
                      </div>
                      {filteredWards.map((wd) => (
                        <div
                          key={wd.name}
                          className="px-4 py-2 hover:bg-[#f7f7f7] cursor-pointer"
                          onClick={() => {
                            setSelectedWard(wd);
                            setUpdateProfileFormData((prev) => ({ ...prev, ward: wd.name }));
                            setIsWardDropdownOpen(false);
                            setWardSearchTerm("");
                          }}
                        >
                          {wd.name}
                        </div>
                      ))}
                      {filteredWards.length === 0 && (
                        <div className="px-4 py-2 text-[#686868]">
                          No ward found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <InputField
                label="Location"
                name="location"
                placeholder="Enter address"
                value={UpdateProfileFormData.location || ""}
                onChange={handleUpdateProfileChange}
              />

              <div className="flex w-full">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={nextStep}
                  type="button"
                  className="text-[14px] w-full font-medium px-6 h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] flex items-center justify-center gap-2"
                >
                  Continue{" "}
                  <img
                    src={Arrow_Right_Icon}
                    alt="arrow-right"
                    className="w-4 h-4"
                  />
                </motion.button>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="flex flex-col gap-[8px] items-start">
                <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
                  Review your details
                </h1>
                <p className="text-[16px] font-normal text-left w-full text-[#686868]">
                  Please review your information carefully before creating your
                  account.
                </p>
              </div>

              <div className="bg-[#ffffff] border border-[#EFEFF3] rounded-[12px] p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-[14px] font-medium text-[#686868]">
                    Account Information
                  </h3>
                  {/* <button type="button" className="text-[#059669] text-sm">
                    <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                  </button> */}
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">
                    {selectedTab === "email" ? "Email address:" : "Phone number:"}
                  </span>
                  <p className="text-[#686868]">{selectedTab === "email" ? formData.email || "NA" : formData.phoneNumber || "NA"}</p>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-[#EFEFF3]">
                  <h3 className="text-[14px] font-medium text-[#686868]">
                    Personal Information
                  </h3>
                  <button
                    type="button"
                    onClick={handleEditPersonalInfo}
                    className="text-[#059669] text-sm hover:opacity-80 transition-opacity"
                  >
                    <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">
                    Full name:
                  </span>
                  <p className="text-[#686868]">
                    {`${UpdateProfileFormData.firstName || ""} ${UpdateProfileFormData.middleName || ""
                      } ${UpdateProfileFormData.lastName || ""}`.trim() || "NA"}
                  </p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">
                    Phone number:
                  </span>
                  <p className="text-[#686868]">
                    {UpdateProfileFormData.phoneNumber || "NA"}
                  </p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">Gender:</span>
                  <p className="text-[#686868]">
                    {UpdateProfileFormData.gender || "NA"}
                  </p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">
                    Date of birth:
                  </span>
                  <p className="text-[#686868]">
                    {UpdateProfileFormData.dateOfBirth || "NA"}
                  </p>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-[#EFEFF3]">
                  <h3 className="text-[14px] font-medium text-[#686868]">
                    Agent Coverage Area
                  </h3>
                  <button
                    type="button"
                    onClick={handleEditCoverageArea}
                    className="text-[#059669] text-sm hover:opacity-80 transition-opacity"
                  >
                    <img src={Edit_Icon} alt="edit" className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">State:</span>
                  <p className="text-[#686868]">
                    {UpdateProfileFormData.state || "NA"}
                  </p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">LGA:</span>
                  <p className="text-[#686868]">
                    {UpdateProfileFormData.lga || "NA"}
                  </p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">Ward:</span>
                  <p className="text-[#686868]">{UpdateProfileFormData.ward || "NA"}</p>
                </div>
                <div className="text-[14px] flex items-center justify-between gap-2 font-normal text-[#686868]">
                  <span className="font-regular text-[#686868]">Location:</span>
                  <p className="text-[#686868]">{UpdateProfileFormData.location || "NA"}</p>
                </div>
              </div>

              <div className="flex w-full">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  type="submit"
                  disabled={isLoading}
                  className="text-[14px] w-full font-medium px-6 h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <Loader2 className="animate-spin w-5 h-5" />
                  ) : (
                    <>Create account </>
                  )}
                </motion.button>
              </div>
            </>
          )}
        </form>

        <button
          onClick={() => {
            prevStep();
          }}
          className="text-center text-[14px] font-normal text-[#686868]"
        >
          Go back
        </button>
      </div>
    </AuthWrapper>
  );
};

// Reusable fields
const InputField = ({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <div className="flex flex-col gap-[8px] w-full">
    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
      {label}
    </label>
    <input
      {...props}
      className="w-full bg-[#ffffff] border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
    />
  </div>
);

const SelectField = ({
  label,
  options,
  ...props
}: {
  label: string;
  options: string[];
} & React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <div className="flex flex-col gap-[8px] w-full">
    <label className="text-[16px] leading-[21.12px] font-regular text-[#686868]">
      {label}
    </label>
    <select
      {...props}
      className="w-full border bg-white rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
    >
      <option value="">Select</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

export default CooperativeOnboardingProcess;
