 
import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Email_Icon, Auth_Forgot_Icon, Link_Icon } from "@/assets/images";
import { AuthWrapper } from "@/components/auth";

type PinStep = "REQUEST_OTP" | "VERIFY_OTP" | "NEW_PIN" | "SUCCESS";

const ForgotPassword = () => {
  const [searchParams] = useSearchParams();
  const isPinFlow = searchParams.get("t") === "pin";

  // Shared state
  const [email, setEmail] = useState("");
  const [isEmailSent, setIsEmailSent] = useState(false);

  // PIN flow specific state
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [pinStep, setPinStep] = useState<PinStep>("REQUEST_OTP");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  // OTP Input handler
  const handleOtpChange = (value: string, index: number) => {
    if (!/^\d*$/.test(value)) return;
    const updatedOtp = [...otp];
    updatedOtp[index] = value;
    setOtp(updatedOtp);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isPinFlow) {
      // TODO: Call API to send password reset email (e.g., await api.requestPasswordReset({ email }))
      setIsEmailSent(true);
      return;
    }

    // PIN Flow Steps
    if (pinStep === "REQUEST_OTP") {
      // TODO: Call API to request PIN reset OTP (e.g., await api.sendPinOtp({ phone }))
      setPinStep("VERIFY_OTP");
    } else if (pinStep === "VERIFY_OTP") {
      // TODO: Call API to verify OTP (e.g., await api.verifyPinOtp({ phone, otp: otp.join('') }))
      setPinStep("NEW_PIN");
    } else if (pinStep === "NEW_PIN") {
      if (newPin !== confirmPin) {
        alert("PINs do not match");
        return;
      }
      // TODO: Call API to update PIN (e.g., await api.resetPin({ phone, newPin }))
      setPinStep("SUCCESS");
    }
  };

  // Helper to render dynamic PIN steps
  const renderPinContent = () => {
    switch (pinStep) {
      case "REQUEST_OTP":
        return (
          <div className="relative flex flex-col gap-[8px]">
            <label htmlFor="phone" className="text-[16px] leading-[21.12px] text-[#686868]">
              Phone number
            </label>
            <input
              type="tel"
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
            />
          </div>
        );

      case "VERIFY_OTP":
        return (
          <div className="flex flex-col gap-4">
            <label className="text-[14px] text-[#686868]">OTP</label>
            <div className="flex justify-between gap-2">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  id={`otp-input-${idx}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, idx)}
                  className="w-12 h-12 text-center text-lg border border-[#E4E4E6] rounded-[8px] focus:border-green-500 focus:outline-none"
                />
              ))}
            </div>
            <div className="flex justify-between text-sm text-[#686868]">
              <span>Didn't receive the OTP?</span>
              {/* TODO: Add resend OTP countdown timer and API call */}
              <button type="button" className="text-[#059669] font-medium">
                Resend OTP
              </button>
            </div>
          </div>
        );

      case "NEW_PIN":
        return (
          <div className="flex flex-col gap-[16px]">
            <div className="flex flex-col gap-[8px]">
              <label className="text-[14px] text-[#686868]">New PIN</label>
              <input
                type="password"
                maxLength={6}
                placeholder="Enter PIN"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
              />
            </div>
            <div className="flex flex-col gap-[8px]">
              <label className="text-[14px] text-[#686868]">Confirm new PIN</label>
              <input
                type="password"
                maxLength={6}
                placeholder="Confirm new PIN"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] focus:outline-none focus:border-green-500"
              />
            </div>
          </div>
        );

      case "SUCCESS":
        return null;
    }
  };

  // Helper to render headings dynamically
  const getHeaderInfo = () => {
    if (!isPinFlow) {
      return {
        title: isEmailSent ? "Check your email" : "Reset your password",
        subtitle: isEmailSent
          ? "If an account exists for the email you entered, we have sent a password reset link. Please check your inbox and follow the instructions."
          : "Enter the email address associated with your NomaOS account. We will send you instructions to reset your password.",
      };
    }

    switch (pinStep) {
      case "REQUEST_OTP":
        return {
          title: "Reset your PIN",
          subtitle: "Enter the phone number associated with your NomaOS account. We will send you instructions to reset your PIN.",
        };
      case "VERIFY_OTP":
        return {
          title: "Check your phone message",
          subtitle: "Enter the 6 digit OTP sent to your registered phone number to reset your PIN.",
        };
      case "NEW_PIN":
        return {
          title: "Create a new PIN",
          subtitle: "Choose a strong PIN you have not used before.",
        };
      case "SUCCESS":
        return {
          title: "PIN updated",
          subtitle: "Your PIN has been reset successfully. You can now sign in with your new password.",
        };
    }
  };

  const { title, subtitle } = getHeaderInfo();

  return (
    <AuthWrapper>
      <div className="w-full max-w-md flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[8px] items-start">
          <img src={Auth_Forgot_Icon} alt="reset icon" className="w-10 h-10" />
          <h1 className="text-[32px] font-medium text-left w-full text-[#1E1E1E]">{title}</h1>
          <p className="text-[16px] font-normal text-left w-full text-[#686868]">{subtitle}</p>
        </div>

        {pinStep === "SUCCESS" ? (
          <Link
            to="/login"
            className="w-full h-[50px] bg-[#059669] text-white rounded-[16px] flex items-center justify-center text-[14px] font-medium"
          >
            Sign in
          </Link>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-[32px]">
            {!isPinFlow ? (
              !isEmailSent && (
                <div className="relative flex flex-col gap-[8px]">
                  <label htmlFor="email" className="text-[16px] leading-[21.12px] text-[#686868]">
                    Email Address
                  </label>
                  <div className="relative">
                    <img src={Email_Icon} alt="email" className="absolute top-[18px] left-3 w-5 h-5" />
                    <input
                      type="email"
                      placeholder="Enter email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value.trim())}
                      className="w-full border rounded-[12px] border-[#E4E4E6] p-[16px] pl-10 focus:outline-none focus:border-green-500 shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]"
                    />
                  </div>
                </div>
              )
            ) : (
              renderPinContent()
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              type="submit"
              className="text-[14px] font-medium w-full h-[50px] bg-[#059669] text-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.06)]"
            >
              <span className="flex items-center justify-center gap-2">
                {!isPinFlow && <img src={Link_Icon} alt="arrow-right" className="w-4 h-4 inline-block" />}
                {!isPinFlow
                  ? isEmailSent
                    ? "Resend Link"
                    : "Send Reset Link"
                  : pinStep === "REQUEST_OTP"
                  ? "Send reset OTP"
                  : pinStep === "VERIFY_OTP"
                  ? "Verify"
                  : "Reset PIN"}
              </span>
            </motion.button>
          </form>
        )}

        <div className="flex justify-center text-sm text-[#686868]">
          <span>Do you remember your credentials? </span>
          <Link to="/login" className="text-[#059669] font-medium ml-1">
            Sign in
          </Link>
        </div>
      </div>
    </AuthWrapper>
  );
};

export default ForgotPassword;