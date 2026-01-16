/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
import React, { useState, useCallback, useEffect, useMemo } from "react";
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
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  LoadBusinessResponsePayload,
  LoginPayloadTypes,
} from "@/services/auth/types";
import { toast } from "react-hot-toast";
import { Auth_Image } from "@/assets/images";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { handleNavigation } from "@/utils/functions/Navigation";
import {
  setSignage,
  setBusinessCode,
  setBusinessName,
  setBusinessLogo,
  setBusinessWebsite,
} from "@/states/slices/businessReducer";
import { emailRegex, phoneNumberRegex } from "@/helperFunction/utils";
import { useSelector } from "react-redux";
import { getSuperRole } from "@/utils/functions/Enums";

const Login = () => {
  const LoginMutation = useMutation(authApis.login);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [showSignupModal, setShowSignupModal] = useState(false);

  const [searchParams] = useSearchParams();
  const bsCd = searchParams.get("bsCd") || import.meta.env.VITE_BSCD;
  const signage = searchParams.get("signage") || import.meta.env.VITE_SIGNAGE; //

  dispatch(setBusinessCode(bsCd));
  dispatch(setSignage(signage));

  const [businessData, setBusinessData] =
    useState<LoadBusinessResponsePayload | null>(null);
  const [selectedTab, setSelectedTab] = useState("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [phoneNumberError, setPhoneNumberError] = useState(false);

  // get business data
  const getBusinessCode = useCallback(async () => {
    if (!bsCd || !signage) return;
    const params = {
      businessCode: bsCd,
      signage: signage,
    };
    try {
      const response = await authApis.loadBusiness(params);
      setBusinessData(response);
      dispatch(setBusinessName(response?.data?.businessName));
      dispatch(setBusinessCode(response?.data?.businessCode));
      dispatch(setBusinessLogo(response?.data?.businessLogo));
      dispatch(setBusinessWebsite(response?.data?.website));
    } catch (error) {
      toast.error("Failed to fetch business data");
    }
  }, [bsCd, signage]);

  useEffect(() => {
    getBusinessCode();
  }, [getBusinessCode]);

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
      username: email,
      password,
      phonenumber: phoneNumber,
      pin,
      loginMethod: selectedTab === "email" ? 0 : 1,
      bsCd,
    };

    try {
      const response = await LoginMutation.mutateAsync(payload);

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

  const handleSignupSelect = (type: string) => {
    setShowSignupModal(false);

    if (type === "farmer") navigate("/signup");
    if (type === "agent") navigate("/auth/agent");

    if (type === "cooperative") navigate("/auth/cooperative");
    if (type === "organization") navigate("/organization");
  };

  // const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  //   e.preventDefault();
  //   setIsLoading(true);
  //   const payload: LoginPayloadTypes = {
  //     username: email,
  //     password,
  //     phonenumber: phoneNumber,
  //     pin,
  //     loginMethod: selectedTab === "email" ? 0 : 1,
  //     bsCd,
  //   };
  //   try {
  //     const response = await LoginMutation.mutateAsync(payload);

  //     dispatch(setToken(response?.data?.token));
  //     dispatch(setRoles(response?.data?.roles));
  //     const userRoles = response?.data?.roles || [];
  //     const superRole = getSuperRole(userRoles);

  //     handleNavigation(superRole, navigate);
  //     toast.success(response?.message);
  //   } catch (error: any) {
  //     toast.error(error?.response?.data?.message || "Login failed");
  //     //toast.error("Login failed");
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  return (
    <div className="flex h-screen">
      <div className="w-1/2 relative hidden md:block">
        <img
          src={Auth_Image}
          alt="login"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-8 relative">
        <div className="w-full lg:w-1/2 flex">
          {businessData?.data?.businessLogo && (
            <img
              src={businessData.data.businessLogo}
              alt="business logo"
              className="absolute top-4 left-4 w-24 rounded-full"
            />
          )}
        </div>
        {businessData?.data?.businessName && (
          <h1 className="absolute top-4 right-4 text-lg font-bold">
            {businessData.data.businessName}
          </h1>
        )}
        <h1 className="text-[40px] font-bold">Welcome Back!</h1>

        <div className="w-full max-w-md">
          <div className="flex border-b mb-4">
            <button
              className={`flex-1 py-2 text-center ${
                selectedTab === "email"
                  ? "border-b-2 border-green-500 font-bold"
                  : ""
              }`}
              onClick={() => setSelectedTab("email")}
            >
              Login with Email
            </button>
            <button
              className={`flex-1 py-2 text-center ${
                selectedTab === "phone"
                  ? "border-b-2 border-green-500 font-bold"
                  : ""
              }`}
              onClick={() => setSelectedTab("phone")}
            >
              Login with Phone Number
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {selectedTab === "email" ? (
              <>
                <div className="relative">
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={handleEmailChange}
                    className={`  w-full border p-3 rounded focus:outline-none focus:ring-0 focus:border-green-500 ${
                      emailError ? "border-red-500" : ""
                    }`}
                  />
                  {emailError && (
                    <p className="text-red-500 text-sm">
                      Please enter a valid email
                    </p>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value.trim())}
                    className="w-full border p-3 rounded focus:outline-none focus:ring-0 focus:border-green-500"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={phoneNumber}
                  onChange={handlePhoneNumberChange}
                  className={`  w-full border p-3 rounded focus:outline-none focus:ring-0 focus:border-green-500 ${
                    phoneNumberError ? "border-red-500" : ""
                  }`}
                />
                {phoneNumberError && (
                  <p className="text-red-500 text-sm">
                    Please enter a valid phone number
                  </p>
                )}
                <div className="relative">
                  <input
                    type={showPin ? "text" : "password"}
                    placeholder="PIN"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full border p-3 rounded focus:outline-none focus:ring-0 focus:border-green-500 "
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-3"
                    onClick={() => setShowPin(!showPin)}
                  >
                    {showPin ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </>
            )}
            <button
              type="submit"
              className="w-full bg-green-500 text-white py-3 rounded disabled:opacity-50"
              disabled={isLoading || handleButtonDisable()}
            >
              {isLoading ? (
                <Loader2 className="animate-spin inline-block" />
              ) : (
                "Login"
              )}
            </button>
          </form>
          <div className="text-sm text-center mt-4">
            {/* <p>
              Don't have account?{" "}
              <button
                onClick={() => setShowSignupModal(true)}
                className="text-green-500 underline"
              >
                Sign up
              </button>
            </p> */}

            {/* <p>
              As a farmer?{" "}
              <Link to="/signup" className="text-green-500">
                Sign up
              </Link>
            </p> */}
            {/* <p>
              <Link to="/forgot-password" className="text-green-500">
                Reset Password
              </Link>
            </p> */}
            {/* Signup + Forgot Password */}
            <div className="text-sm text-center mt-4">
              <p>
                Don't have an account?{" "}
                <button
                  onClick={() => setShowSignupModal(true)}
                  className="text-green-500 underline"
                >
                  Sign up
                </button>
              </p>

              <p>
                <Link to="/forgot-password" className="text-green-500">
                  Reset Password
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* SIGNUP MODAL */}
      {showSignupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white w-80 p-6 rounded-xl shadow-lg">
            <h2 className="text-lg font-semibold mb-4 text-center">
              Select Signup Type
            </h2>

            <div className="flex flex-col gap-3">
              <button
                onClick={() => handleSignupSelect("farmer")}
                className="w-full p-3 bg-green-600 text-white rounded-lg"
              >
                Sign up as Farmer
              </button>
              <button
                onClick={() => handleSignupSelect("cooperative")}
                className="w-full p-3 bg-red-600 text-white rounded-lg"
              >
                Sign up as Cooperative
              </button>
              <button
                onClick={() => handleSignupSelect("agent")}
                className="w-full p-3 bg-blue-600 text-white rounded-lg"
              >
                Sign up as Agent
              </button>

              <button
                onClick={() => handleSignupSelect("organization")}
                className="w-full p-3 bg-orange-600 text-white rounded-lg"
              >
                Sign up as an Organization
              </button>
            </div>

            <button
              onClick={() => setShowSignupModal(false)}
              className="mt-4 w-full text-center text-gray-500 hover:text-gray-700 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
