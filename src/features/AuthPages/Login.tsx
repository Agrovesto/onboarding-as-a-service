/* eslint-disable @typescript-eslint/no-explicit-any */
 

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import {
  Auth_User_Icon,
  Email_Icon,
  Eye_Off_Icon,
  Eye_Open_Icon,
  Password_Icon,
  Phone_Icon,
  Arrow_Right_Icon,
} from "@/assets/images";
import { AuthWrapper } from "@/components/auth";
import SelectOrganizationModal from "@/features/AuthPages/components/SelectOrganizationModal";
import { emailRegex, PHONE_NUMBER_DIGIT_LENGTH, PHONE_NUMBER_INVALID_MESSAGE, sanitizePhoneNumber, validatePhoneNumber } from "@/helperFunction/utils";
import { useAppDispatch } from "@/hooks";
import { authApis } from "@/services/auth/authApis";
import { LoginPayloadTypes, UserPayload } from "@/services/auth/types";
import {
  isAuthenticated,
  setToken,
  setRoles,
  setActiveRole,
  selectRoles,
  selectOrganizations,
  selectActiveOrganization,
  setOrganizations,
  setActiveOrganization,
  setUser,
  type OrganizationDto,
} from "@/states/slices/authReducer";
import { setBusinessCode } from "@/states/slices/businessReducer";
import { getSuperRole } from "@/utils/functions/Enums";
import { handleNavigation } from "@/utils/functions/Navigation";



const Login = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  //const [showSignupModal, setShowSignupModal] = useState(false);

  const bsCd = import.meta.env.VITE_BUSINESS_CODE || "";

  if (!bsCd) {
    console.error("VITE_BUSINESS_CODE is not set in environment variables");
  }

  dispatch(setBusinessCode(bsCd));
  // dispatch(setSignage(signage));

  // const [businessData, setBusinessData] =
  //   useState<LoadBusinessResponsePayload | null>(null);

  // get business data
  // const getBusinessCode = useCallback(async () => {
  //   if (!bsCd) return;
  //   const params = {
  //     businessCode: bsCd,
  //   };
  //   try {
  //     const response = await authApis.loadBusiness(params);
  //     setBusinessData(response);
  //     dispatch(setBusinessName(response?.data?.businessName));
  //     dispatch(setBusinessCode(response?.data?.businessCode));
  //     dispatch(setBusinessLogo(response?.data?.businessLogo));
  //     dispatch(setBusinessWebsite(response?.data?.website));
  //   } catch (error) {
  //     toast.error("Failed to fetch business data");
  //   }
  // }, [bsCd, signage, dispatch]);

  // useEffect(() => {
  //   getBusinessCode();
  // }, [getBusinessCode]);

  const [selectedTab, setSelectedTab] = useState("phone");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [phoneNumberError, setPhoneNumberError] = useState(false);
  const [pendingOrgSelection, setPendingOrgSelection] = useState(false);
  const [pendingNavigateRole, setPendingNavigateRole] = useState<string | null>(null);

  const authenticated = useSelector(isAuthenticated);
  const userRoles = useSelector(selectRoles);
  const organizations = useSelector(selectOrganizations);
  const activeOrganization = useSelector(selectActiveOrganization);

  const superRole = useMemo(() => getSuperRole(userRoles), [userRoles]);

  const needsOrganizationSelection =
    organizations.length > 1 && activeOrganization == null;

  useEffect(() => {
    if (!authenticated || !superRole) return;
    if (needsOrganizationSelection || pendingOrgSelection) return;
    handleNavigation(superRole, navigate);
  }, [
    authenticated,
    superRole,
    navigate,
    needsOrganizationSelection,
    pendingOrgSelection,
  ]);

  // validate email
  const validateEmail = (email: string) => {
    return emailRegex.test(email);
  };

  // handle email change
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value.trim());
    setEmailError(!validateEmail(e.target.value.trim()));
  };

  // handle phone number change
  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = sanitizePhoneNumber(e.target.value);
    setPhoneNumber(nextValue);
    setPhoneNumberError(nextValue.length > 0 && !validatePhoneNumber(nextValue));
  };

  const handlePhoneNumberBlur = () => {
    setPhoneNumberError(!validatePhoneNumber(phoneNumber));
  };

  //validate button disable
  const handleButtonDisable = () => {
    if (selectedTab === "email") {
      return emailError || !email || !password;
    }
    return phoneNumberError || !phoneNumber || !pin;

  };


  // handle login
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!bsCd) {
      toast.error("Business code is missing. Please check your configuration.");
      return;
    }

    setIsLoading(true);

    // Only send credentials for the active method (plus loginMethod for the API)
    const payload: LoginPayloadTypes =
      selectedTab === "email"
        ? { email, password, loginMethod: 0 }
        : { phonenumber: phoneNumber, pin, loginMethod: 1 };

    try {
      const params = {
        businessCode: bsCd,
      };
      const response = await authApis.login(params, payload);

      // console.log("response", response);
      // Save token and roles
      dispatch(setToken(response?.data?.token));
      dispatch(setRoles(response?.data?.roles));
      dispatch(setUser(response?.data as UserPayload));

      const orgs = response?.data?.organizations || [];
      dispatch(setOrganizations(orgs));

      const loginRoles = response?.data?.roles || [];
      const nextSuperRole = getSuperRole(loginRoles);
      dispatch(setActiveRole(nextSuperRole));

      if (orgs.length === 1 && orgs[0] != null) {
        dispatch(setActiveOrganization(orgs[0]));
        handleNavigation(nextSuperRole, navigate);
      } else if (orgs.length > 1) {
        dispatch(setActiveOrganization(null));
        setPendingNavigateRole(nextSuperRole);
        setPendingOrgSelection(true);
      } else {
        dispatch(setActiveOrganization(null));
        handleNavigation(nextSuperRole, navigate);
      }

      toast.success(response?.message);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Completes login navigation after the user picks an organization.
   *
   * @param organization - Organization chosen in the picker modal
   */
  const handleOrganizationSelected = (organization: OrganizationDto): void => {
    dispatch(setActiveOrganization(organization));
    setPendingOrgSelection(false);
    const roleToNavigate = pendingNavigateRole ?? superRole;
    setPendingNavigateRole(null);
    if (roleToNavigate) {
      handleNavigation(roleToNavigate, navigate);
    }
  };

  // handle tab switch
  const handleTabSwitch = (tab: string) => {
    if (tab === "email") {
      setEmail("");
      setPassword("");
      setEmailError(false);
    } else {
      setPhoneNumber("");
      setPin("");
      setPhoneNumberError(false);
    }
    setSelectedTab(tab);
  };

  // const handleSignupSelect = (type: string) => {
  //   setShowSignupModal(false);

  //   if (type === "farmer") navigate("/signup");
  //   if (type === "agent") navigate("/auth/agent");

  //   if (type === "cooperative") navigate("/auth/cooperative");
  //   if (type === "organization") navigate("/organization");
  // };

  return (
    <>
    <AuthWrapper
    // businessLogo={businessData?.data?.businessLogo}
    // businessName={businessData?.data?.businessName}
    >
      <div className="w-full max-w-md flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[8px] items-start">
          <img src={Auth_User_Icon} alt="user" className="w-10 h-10" />
          <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
            Sign in
          </h1>
          <p className="text-[16px] font-normal text-left w-full text-[#686868]">
            Enter your credentials to access your account
          </p>
        </div>

        <div className="flex bg-[#f7f7f7] border border-[#E9E9E9] rounded-[12px] p-[4px] tabs">
          <button
            className={`flex-1 py-2 text-center ${selectedTab === "phone"
              ? "bg-white border rounded-[10px] border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
              : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
              }`}
            onClick={() => handleTabSwitch("phone")}
          >
            Phone Number
          </button>
          <button
            className={`flex-1 py-2 text-center ${selectedTab === "email"
              ? "bg-white border rounded-[10px] border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
              : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
              }`}
            onClick={() => handleTabSwitch("email")}
          >
            Email Address
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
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
                    placeholder="Enter email address"
                    value={email.trim()}
                    onChange={handleEmailChange}
                    className={`  w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500 ${emailError ? "border-red-500" : ""
                      }`}
                  />
                </div>

                {emailError && (
                  <p className="text-red-500 text-sm">
                    Please enter a valid email
                  </p>
                )}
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
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={password.trim()}
                    onChange={(e) => setPassword(e.target.value.trim())}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-[18px]"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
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
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                    placeholder="Phone Number"
                    value={phoneNumber}
                    onBlur={handlePhoneNumberBlur}
                    onChange={handlePhoneNumberChange}
                    className={`w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500 ${phoneNumberError ? "border-red-500" : ""
                      }`}
                  />
                  {phoneNumberError && (
                    <p className="text-red-500 text-sm">
                      {PHONE_NUMBER_INVALID_MESSAGE}
                    </p>
                  )}
                </div>
              </div>
              <div className="relative flex flex-col gap-[8px]">
                <label
                  htmlFor="pin"
                  className="text-[16px] leading-[21.12px] font-regular text-[#686868]"
                >
                  PIN
                </label>
                <div className="relative">
                  <img
                    src={Password_Icon}
                    alt="pin"
                    className="absolute top-[18px] left-3 w-5 h-5"
                  />
                  <input
                    type={showPin ? "text" : "password"}
                    placeholder="PIN"
                    value={pin.trim()}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500 "
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-[18px]"
                    onClick={() => setShowPin(!showPin)}
                  >
                    {showPin ? (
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
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-[16px] leading-[21.12px] font-regular text-[#059669]"
            >
              Forgot Password?
            </Link>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            type="submit"
            disabled={isLoading || handleButtonDisable()}
            className="text-[14px] font-medium  w-full h-[50px] bg-[#059669]  text-white rounded-[16px] border border-white px-4 py-3 shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]  hover:bg-[#047857] disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="animate-spin inline-block" />
            ) : (
              <p className="text-[14px] font-medium ">
                Sign in{" "}
                <img
                  src={Arrow_Right_Icon}
                  alt="arrow-right"
                  className="w-4 h-4 inline-block"
                />
              </p>
            )}
          </motion.button>
        </form>

        {/* Signup + Forgot Password */}
        <div className="text-sm text-center ">
          <p className="text-[14px] leading-[21.12px] font-regular text-[#686868]">
            New to NomaOS?{" "}
            <button
              onClick={() => navigate("/signup")}
              className="text-[#059669] underline"
            >
              Create account
            </button>
            &nbsp;to get started
          </p>
        </div>
      </div>
    </AuthWrapper>
    <SelectOrganizationModal
      isOpen={pendingOrgSelection && organizations.length > 1}
      organizations={organizations}
      onSelect={handleOrganizationSelected}
      required
    />
    </>
  );
};

export default Login;
