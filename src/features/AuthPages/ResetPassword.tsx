/* eslint-disable @typescript-eslint/no-unused-vars */

import React, { useState } from "react";

import { AuthWrapper } from "@/components/auth";
import {
  //Email_Icon,
  Auth_Reset_Icon,
  //Link_Icon,
  Password_Icon,
  Eye_Off_Icon,
  Eye_Open_Icon,
  Password_Updated_Icon,
} from "@/assets/images";
import { motion } from "framer-motion";

const ResetPassword = () => {
  //const [email, setEmail] = useState("");
  //const [isEmailSent, setIsEmailSent] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const [onResetSuccess, setOnResetSuccess] = useState(true);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value.trim());
    setPasswordError("");
  };

  const handleConfirmPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setConfirmPassword(e.target.value.trim());
    setConfirmPasswordError("");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match");
      setConfirmPasswordError("Passwords do not match");
    }
  };
  return (
    <AuthWrapper>
      <div className="w-full max-w-md flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[8px] items-start">
          <img
            src={onResetSuccess ? Password_Updated_Icon : Auth_Reset_Icon}
            alt="password reset"
            className="w-10 h-10"
          />
          <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
            {onResetSuccess ? "Password Updated" : "Create a new password"}
          </h1>
          <p className="text-[16px] font-normal text-left w-full text-[#686868]">
            {onResetSuccess ? "Your password has been reset successfully. You can now sign in with your new password." : "Choose a strong password you have not used before."}
          </p>
        </div>

        <form className="flex flex-col gap-[16px]">
          {onResetSuccess ? (
            <></>
          ) : (
            <div className="flex flex-col gap-[16px]">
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
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value.trim())}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-[18px]"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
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
            </div>
          )}

          <motion.button
            whileHover={{ scale: 1.05 }}
            type="submit"
            className="text-[14px] mt-[16px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)]"
          >
            <p className="text-[14px] font-medium flex items-center justify-center gap-2">
              {onResetSuccess ? "Back to Login" : "Reset Password"}{" "}
            </p>
          </motion.button>
        </form>
      </div>
    </AuthWrapper>
  );
};

export default ResetPassword;
