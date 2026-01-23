/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import React, { useState, useEffect, useMemo,  } from "react";
import { authApis } from "@/services/auth/authApis";
import { useMutation } from "react-query";
import {
  isAuthenticated,
  setToken,
  setRoles,
  selectRoles,
  setOrganizations,
  setUser,
} from "@/states/slices/authReducer";
import { useAppDispatch } from "@/hooks";
import { Link, useNavigate,  } from "react-router-dom";
import {
  LoginPayloadTypes,
  LoginResponsePayload,
} from "@/services/auth/types";
import { toast } from "react-hot-toast";
import {
  Auth_User_Icon,
  Email_Icon,
  Eye_Off_Icon,
  Eye_Open_Icon,
  Password_Icon,
  Phone_Icon,
  Arrow_Right_Icon,
} from "@/assets/images";
import { Loader2 } from "lucide-react";
import { handleNavigation } from "@/utils/functions/Navigation";
import {
  setBusinessCode,

} from "@/states/slices/businessReducer";
import { emailRegex, phoneNumberRegex } from "@/helperFunction/utils";
import { useSelector } from "react-redux";
import { getSuperRole } from "@/utils/functions/Enums";
import { motion } from "framer-motion";
import { AuthWrapper } from "@/components/auth";

const Login = () => {
  const LoginMutation = useMutation<LoginResponsePayload, Error, { params: any, payload: LoginPayloadTypes }>(authApis.login as any);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  //const [showSignupModal, setShowSignupModal] = useState(false);


  const bsCd = import.meta.env.VITE_BUSINESS_CODE;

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

  const authenticated = useSelector(isAuthenticated);
  const userRoles = useSelector(selectRoles);

  const superRole = useMemo(() => getSuperRole(userRoles), [userRoles]);

  useEffect(() => {
    if (authenticated && superRole) {
      handleNavigation(superRole, navigate);
    }
  }, [authenticated, superRole, navigate]);

  // validate email
  const validateEmail = (email: string) => {
    return emailRegex.test(email);
  };

  // validate phone number
  const validatePhoneNumber = (phoneNumber: string) => {
    return phoneNumberRegex.test(phoneNumber);
  };

  // handle email change
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value.trim());
    setEmailError(!validateEmail(e.target.value.trim()));
  };

  // handle phone number change
  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhoneNumber(e.target.value.trim());
    setPhoneNumberError(!validatePhoneNumber(e.target.value.trim()));
  };

  //validate button disable
  const handleButtonDisable = () => {
    if (selectedTab === "email") {
      return emailError || !email || !password;
    } else {
      return phoneNumberError || !phoneNumber || !pin;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const payload: LoginPayloadTypes = {
      phonenumber: phoneNumber || "",
      pin: pin || "",
      loginMethod: selectedTab === "email" ? 0 : 1,
    };

    try {
      const response = await LoginMutation.mutateAsync({ params: { businessCode: bsCd }, payload });

      // Save token and roles
      dispatch(setToken(response?.data?.token));
      dispatch(setRoles(response?.data?.roles));
      console.log("id", response?.data?.id);
      dispatch(setUser({ id: response?.data?.id } as any)); // minimal for referral link

      const orgs = response?.data?.organizations || [];
      // Save organization codes in Redux
      dispatch(setOrganizations(orgs));

      // Keep your current navigation logic
      const userRoles = response?.data?.roles || [];
      const superRole = getSuperRole(userRoles);
      handleNavigation(superRole, navigate);

      toast.success(response?.message);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  // const handleSignupSelect = (type: string) => {
  //   setShowSignupModal(false);

  //   if (type === "farmer") navigate("/signup");
  //   if (type === "agent") navigate("/auth/agent");

  //   if (type === "cooperative") navigate("/auth/cooperative");
  //   if (type === "organization") navigate("/organization");
  // };

  return (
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
                className={`flex-1 py-2 text-center ${
                  selectedTab === "phone"
                    ? "bg-white border rounded-[10px] border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
                    : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
                }`}
                onClick={() => setSelectedTab("phone")}
              >
                Phone Number
              </button>
              <button
                className={`flex-1 py-2 text-center ${
                  selectedTab === "email"
                    ? "bg-white border rounded-[10px] border-[#ECECF0] text-[#1E1E1E] text-[16px] leading-[21.12px] font-regular"
                    : "text-[#686868] text-[16px] leading-[21.12px] font-regular"
                }`}
                onClick={() => setSelectedTab("email")}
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
                        value={email}
                        onChange={handleEmailChange}
                        className={`  w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500 ${
                          emailError ? "border-red-500" : ""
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
                        value={password}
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
                        type="text"
                        placeholder="Phone Number"
                        value={phoneNumber}
                        onChange={handlePhoneNumberChange}
                        className={`  w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500 ${
                          phoneNumberError ? "border-red-500" : ""
                        }`}
                      />
                      {phoneNumberError && (
                        <p className="text-red-500 text-sm">
                          Please enter a valid phone number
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
                        value={pin}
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
                className="text-[14px] font-medium  w-full h-[50px] bg-[#059669]  text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)] disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin inline-block" />
                ) : (
                  <p className="text-[14px] font-medium ">
                    Sign in <img src={Arrow_Right_Icon} alt="arrow-right" className="w-4 h-4 inline-block" />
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
  );
};

export default Login;
