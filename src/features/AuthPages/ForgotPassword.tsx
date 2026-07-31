

/* eslint-disable @typescript-eslint/no-unused-vars */
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Email_Icon, Auth_Forgot_Icon, Link_Icon } from "@/assets/images";
import { AuthWrapper } from "@/components/auth";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isEmailSent, setIsEmailSent] = useState(false);

  return (
    <AuthWrapper>
      <div className="w-full max-w-md flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[8px] items-start">
          <img
            src={Auth_Forgot_Icon}
            alt="password reset"
            className="w-10 h-10"
          />
          <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">
            {isEmailSent ? "Check your email" : "Reset your password"}
          </h1>
          <p className="text-[16px] font-normal text-left w-full text-[#686868]">
            {isEmailSent
              ? "If an account exists for the email you entered, we have sent a password reset link. Please check your inbox and follow the instructions."
              : "Enter the email address associated with your NomaOS account. We will send you instructions to reset your password."}
          </p>
        </div>

        <form className="flex flex-col gap-[32px]">
            {isEmailSent ? (
     <>
                </>
            ): (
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
                    onChange={(e) => setEmail(e.target.value.trim())}
                    className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] focus:ring-0 focus:border-green-500"
                  />
                </div>
              </div>
               
            )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            type="submit"
            className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)]"
          >
            <p className="text-[14px] font-medium flex items-center justify-center gap-2">
              <img
                src={Link_Icon}
                alt="arrow-right"
                className="w-4 h-4 inline-block"
              />
              {isEmailSent ? "Resend Link" : "Send Reset Link"}{" "}
            </p>
          </motion.button>
        </form>
        <div className="flex justify-center"> <Link to="/login">Back to Login</Link> </div>
      </div>
    </AuthWrapper>
  );
};

export default ForgotPassword;
