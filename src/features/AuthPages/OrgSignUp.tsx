/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Auth_Image } from "@/assets/images";
import { Loader2, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import {
  setSignage,
  setBusinessCode,
  setBusinessName,
  setBusinessLogo,
  setBusinessWebsite,
} from "@/states/slices/businessReducer";
import authApis from "@/services/auth/authApis";
import { useAppDispatch } from "@/hooks";
import { LoadBusinessResponsePayload } from "@/services/auth/types";
import { emailRegex } from "@/helperFunction/utils";

const OrgSignUp = () => {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const bsCd = searchParams.get("bsCd") || import.meta.env.VITE_BSCD;
  const signage = searchParams.get("signage") || import.meta.env.VITE_SIGNAGE;
  const [showSignupModal, setShowSignupModal] = useState(false);

  const [businessData, setBusinessData] =
    useState<LoadBusinessResponsePayload | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    organizationName: "",
    contactPerson: "",
    contact: "",
    contactEmail: "",
    organizationEmail: "",
    password: "",
    confirmPassword: "",
    location: "",
  });

  const [emailError, setEmailError] = useState(false);

  // Load business details
  const getBusinessCode = useCallback(async () => {
    if (!bsCd || !signage) return;

    try {
      const response = await authApis.loadBusiness({
        businessCode: bsCd,
        signage: signage,
      });

      setBusinessData(response);

      dispatch(setBusinessName(response?.data?.businessName));
      dispatch(setBusinessCode(response?.data?.businessCode));
      dispatch(setBusinessLogo(response?.data?.businessLogo));
      dispatch(setBusinessWebsite(response?.data?.website));
      dispatch(setSignage(signage));
    } catch (error) {
      console.log("Error fetching business data:", error);
      toast.error("Failed to fetch business data");
    }
  }, [bsCd, signage]);

  useEffect(() => {
    getBusinessCode();
  }, [getBusinessCode]);

  const validateEmail = (value: string) => emailRegex.test(value);

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.trim();
    setFormData({ ...formData, organizationEmail: value });
    setEmailError(!validateEmail(value));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      return toast.error("Passwords do not match!");
    }

    if (emailError) {
      return toast.error("Please fix email errors before submitting");
    }

    const params = {
      businessCode: bsCd,
      env: import.meta.env.VITE_ENV,
      roleName: "Organization",
    };

    try {
      setIsLoading(true);

      const response = await authApis.Orgsignup(formData, params);

      toast.success(response?.message);
      navigate(`/login`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to submit data");
    } finally {
      setIsLoading(false);
    }
  };
  const handleSignupSelect = (type: string) => {
    setShowSignupModal(false);

    if (type === "farmer") navigate("/signup");

    if (type === "cooperative") navigate("/auth/cooperative");
    if (type === "organization") navigate("/organization");
  };
  const isSubmitDisabled =
    !formData.organizationEmail ||
    !formData.password ||
    !formData.confirmPassword ||
    !formData.organizationName ||
    !formData.contactPerson ||
    !formData.contact ||
    !formData.contactEmail ||
    !formData.location ||
    emailError ||
    formData.password !== formData.confirmPassword;

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left side image */}
      <div className="w-1/2 relative hidden md:block">
        <img
          src={Auth_Image}
          alt="login"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Right side form */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center px-10 relative">
        {/* Business branding */}
        {businessData?.data?.businessLogo && (
          <img
            src={businessData.data.businessLogo}
            alt="business logo"
            className="absolute top-4 left-4 w-20 rounded-full shadow-md"
          />
        )}

        {businessData?.data?.businessName && (
          <h1 className="absolute top-5 right-4 text-lg font-bold text-gray-700">
            {businessData.data.businessName}
          </h1>
        )}

        <h1 className="text-xl font-bold mb-6 text-gray-800">
          Register Your Organization
        </h1>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 w-full max-w-lg bg-white p-6 rounded-xl shadow-md"
        >
          {/* Email + Location */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-medium">Organization Email</label>
              <input
                type="email"
                placeholder="Email"
                value={formData.organizationEmail}
                onChange={handleEmailChange}
                className={`w-full border p-3 rounded focus:outline-none ${
                  emailError ? "border-red-500" : "focus:border-green-500"
                }`}
              />
              {emailError && (
                <p className="text-red-500 text-sm">Invalid email address</p>
              )}
            </div>

            <div>
              <label className="font-medium">Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Organization location"
                className="w-full border p-3 rounded focus:outline-none focus:border-green-500"
              />
            </div>
          </div>

          {/* Passwords */}
          <div className="grid grid-cols-2 gap-4">
            {/* Password */}
            <div className="relative">
              <label className="font-medium">Password</label>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full border p-3 rounded focus:outline-none focus:border-green-500"
                placeholder="Enter password"
              />
              <button
                type="button"
                className="absolute right-3 top-10 text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>

            {/* Confirm */}
            <div className="relative">
              <label className="font-medium">Confirm Password</label>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full border p-3 rounded focus:outline-none focus:border-green-500"
                placeholder="Confirm password"
              />
              <button
                type="button"
                className="absolute right-3 top-10 text-gray-600"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff /> : <Eye />}
              </button>

              {formData.password &&
                formData.confirmPassword &&
                formData.password !== formData.confirmPassword && (
                  <p className="text-red-500 text-sm">Passwords do not match</p>
                )}
            </div>
          </div>

          {/* Organization fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-medium">Organization Name</label>
              <input
                type="text"
                name="organizationName"
                value={formData.organizationName}
                onChange={handleChange}
                className="w-full p-3 border rounded focus:border-green-500"
                placeholder="Company name"
              />
            </div>

            <div>
              <label className="font-medium">Contact Person</label>
              <input
                type="text"
                name="contactPerson"
                value={formData.contactPerson}
                onChange={handleChange}
                className="w-full p-3 border rounded focus:border-green-500"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="font-medium">Contact Phone</label>
              <input
                type="text"
                name="contact"
                value={formData.contact}
                onChange={handleChange}
                className="w-full p-3 border rounded focus:border-green-500"
                placeholder="080xxxxxxx"
              />
            </div>

            <div>
              <label className="font-medium">Contact Email</label>
              <input
                type="email"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleChange}
                className="w-full p-3 border rounded focus:border-green-500"
                placeholder="xyz@xyz.com"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading || isSubmitDisabled}
            className="w-full bg-green-600 text-white py-3 rounded-md font-semibold disabled:opacity-50 flex items-center justify-center"
          >
            {isLoading ? <Loader2 className="animate-spin" /> : "Register"}
          </button>

          {/* Login */}
          <p className="text-sm text-gray-600 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-green-600 font-medium">
              Login
            </Link>
          </p>
          <p>
            Not an organization?{" "}
            <button
              onClick={() => setShowSignupModal(true)}
              className="text-green-500 underline"
            >
              Sign up
            </button>
          </p>
        </form>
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
                className="w-full p-3 bg-orange-600 text-white rounded-lg"
              >
                Sign up as an Agent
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

export default OrgSignUp;
