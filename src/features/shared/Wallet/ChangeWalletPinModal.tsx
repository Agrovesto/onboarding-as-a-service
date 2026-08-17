import { CheckCircle2, Lock, Mail, Smartphone } from 'lucide-react';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import Modal from '@/components/ui/modal';
import { sharedApis } from '@/services/shared';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

/* ------------------------------------------------------------------ */
/*  Types & Utility Helpers                                           */
/* ------------------------------------------------------------------ */

type Step =
    | 'ENTER_OLD_PIN'
    | 'FORGOT_PIN_TARGET'
    | 'FORGOT_PIN_EMAIL'
    | 'VERIFY_OTP'
    | 'CREATE_NEW_PIN'
    | 'SUCCESS';

type DeliveryChannel = 'EMAIL' | 'SMS';

interface ChangeWalletPinModalProps {
    isOpen: boolean;
    onClose: () => void;
    walletId: number;
    onSuccess?: () => void;
}

/** Obfuscates user email for privacy (e.g. j*****@example.com) */
const obfuscateEmail = (email: string): string => {
    if (!email.includes('@')) return 'N/A';
    const [local, domain] = email.split('@');
    const visible = local.slice(0, 1);
    return `${visible}*****@${domain}`;
};

/** Obfuscates user phone for privacy (e.g. ******90) */
const obfuscatePhone = (phone: string): string => {
    if (!phone || phone.length < 4) return '******';
    const lastDigits = phone.slice(-2);
    return `******${lastDigits}`;
};

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

    const ChangeWalletPinModal: React.FC<ChangeWalletPinModalProps> = ({ isOpen, onClose, walletId, onSuccess }) => {
        const [step, setStep] = useState<Step>('ENTER_OLD_PIN');
        const [submitting, setSubmitting] = useState(false);

        // Form States
        const [oldPin, setOldPin] = useState('');
        const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
        const [newPin, setNewPin] = useState('');
        const [confirmPin, setConfirmPin] = useState('');
        const [resetToken, setResetToken] = useState<string | null>(null);
        const [selectedChannel, setSelectedChannel] = useState<DeliveryChannel>('EMAIL');

        // OTP Timer State
        const [resendTimer, setResendTimer] = useState(58);
        const [isTimerActive, setIsTimerActive] = useState(false);

        const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

        const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';
        const user = useSelector(selectUser);

        const maskedEmail = obfuscateEmail(user?.email ?? '');
        const maskedPhone = obfuscatePhone(user?.phone_number ?? '');

        // Reset Modal Form State
        const reset = useCallback(() => {
            setStep('ENTER_OLD_PIN');
            setSubmitting(false);
            setOldPin('');
            setOtp(['', '', '', '', '', '']);
            setNewPin('');
            setConfirmPin('');
            setResetToken(null);
            setSelectedChannel('EMAIL');
            setResendTimer(58);
            setIsTimerActive(false);
        }, []);

        const handleClose = useCallback(() => {
            onClose();
            reset();
        }, [onClose, reset]);

    useLayoutEffect(() => {
        if (isOpen) {
        reset();
        }
    }, [isOpen, reset]);

    // Handle OTP Countdown Timer
        useEffect(() => {
            let interval: ReturnType<typeof setInterval>;
            
            if (isTimerActive && resendTimer > 0) {
                interval = setInterval(() => {
                setResendTimer((prev) => prev - 1);
                }, 1000);
            } else if (resendTimer === 0) {
                setIsTimerActive(false);
            }
            
            return () => clearInterval(interval);
        }, [isTimerActive, resendTimer]);

    /* ------------------------------------------------------------------ */
    /*  Handlers & API Execution Flow                                     */
    /* ------------------------------------------------------------------ */

    // 1. Submit Old PIN
    const handleVerifyOldPin = async () => {
        if (oldPin.length < 4) {
            toast.error('Please enter a valid 4-digit PIN');
            return;
        }
        setSubmitting(true);
        try {
            const res = await sharedApis.validateWalletPin({
                businessCode,
                userId: user?.id,
                payload: {
                    walletId,
                    pin: oldPin,
                },
            });

            if (res.succeeded && res.data.token) {
                setResetToken(res.data.token);
                setStep('CREATE_NEW_PIN');
            } else {
                toast.error(res.message || 'Incorrect PIN entered.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            const errorMessage = errorObj.response?.data?.message ?? 'Unable to verify PIN. Please try again.';
            
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    // 2. Request OTP (Forgot PIN)
    const handleSendVerificationCode = async () => {
        setSubmitting(true);
        try {
            const res = await sharedApis.sendPinResetOtp({
                businessCode,
                userId: user?.id,
                channel: selectedChannel,
            });

            if (res.succeeded) {
                toast.success(res.message || `Verification code sent via ${selectedChannel === 'EMAIL' ? 'email' : 'SMS'}.`);
                setStep('VERIFY_OTP');
                setResendTimer(58);
                setIsTimerActive(true);
            } else {
                toast.error(res.message || 'Failed to send verification code.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            const errorMessage = errorObj.response?.data?.message ?? 'Network error. Please try again.';
            
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    // 3. Verify OTP
    const handleVerifyOtp = async () => {
        const otpCode = otp.join('');
        if (otpCode.length < 6) {
            toast.error('Please enter the full 6-digit code');
            return;
        }
        setSubmitting(true);
        try {
            const res = await sharedApis.verifyPinResetOtp({
                businessCode,
                userId: user?.id,
                payload: {
                    otp: otpCode,
                },
            });
            if (res.succeeded && res.data.token) {
                setResetToken(res.data.token);
                setStep('CREATE_NEW_PIN');
            } else {
                toast.error(res.message || 'Invalid verification code.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            const errorMessage = errorObj.response?.data?.message ?? 'Verification failed. Please try again.';

            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    // 4. Submit New PIN
    const handleSetNewPin = async () => {
        if (newPin.length < 4) {
            toast.error('PIN must be 4 digits');
            return;
        }
        if (newPin !== confirmPin) {
            toast.error('PINs do not match');
            return;
        }
        if (!resetToken) {
            toast.error('Session expired. Please restart the process.');
            reset();
            return;
        }

        setSubmitting(true);
        try {
            const res = await sharedApis.updateWalletPin({
                businessCode,
                userId: user?.id,
                payload: {
                    walletId,
                    newPin,
                    confirmNewPin: confirmPin,
                    token: resetToken,
                },
            });

            if (res.succeeded) {
                setStep('SUCCESS');
                if (onSuccess) {
                    toast.success(res.message || 'PIN changed successfully.');
                    onSuccess()
                };
                
            } else {
                toast.error(res.message || 'Failed to change PIN.');
            }
        } catch (err: unknown) {
            const errObj = err as { response?: { data?: { message?: string } } };
            toast.error(errObj.response?.data?.message ?? 'Unable to update PIN. Please try again.');

        } finally {
            setSubmitting(false);
        }
    };

    // OTP Input Box Logic
    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);

        // Auto-focus next field
        if (value && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpInputRefs.current[index - 1]?.focus();
        }
    };

    return (
        <Modal width={step === 'SUCCESS' ? '480px' : '450px'} isOpen={isOpen} onClose={handleClose}>
            <div className="p-4">
                {/* STEP 1: Enter Current PIN */}
                {step === 'ENTER_OLD_PIN' && (
                <>
                    <div className="flex flex-col items-center py-4 text-center">
                        <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                            <Lock className="w-6 h-6 text-[#008F62]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Change Wallet PIN</h2>
                        <p className="text-[#686868] text-[13px] mt-1">Enter your current Wallet PIN to continue</p>
                    </div>

                    <div className="bg-[#FCFCFC] -mx-4 p-4 my-2">
                        <label htmlFor="oldPin" className="block text-[#686868] text-[13px] font-medium mb-2">Current Wallet PIN</label>
                        <input
                            type="password"
                            maxLength={4}
                            inputMode="numeric"
                            id="oldPin"
                            value={oldPin}
                            onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter 4 digit PIN"
                            className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                        />
                        <div className="flex justify-end mt-2">
                            <button
                            type="button"
                            onClick={() => setStep('FORGOT_PIN_TARGET')}
                            className="text-[#059669] text-[13px] font-medium hover:underline"
                            >
                            Forgot PIN
                            </button>
                        </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleVerifyOldPin()}
                            disabled={oldPin.length < 4 || submitting}
                            className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Verifying…' : 'Continue'}
                        </button>
                    </div>
                </>
                )}

                {/* STEP 2A: Forgot PIN - Select Channel Target */}
                {step === 'FORGOT_PIN_TARGET' && (
                    <>
                        <div className="flex flex-col items-center py-4 text-center">
                            <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                                <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                                    <Lock className="w-6 h-6 text-[#008F62]" />
                                </div>
                            </div>
                            <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Forgot your Wallet PIN?</h2>
                            <p className="text-[#686868] text-[13px] mt-1 max-w-[320px]">
                                Select where you would like to receive your verification code to reset your PIN.
                            </p>
                        </div>

                        <fieldset className="bg-[#FCFCFC] -mx-4 p-4 my-2 space-y-3 border-0">
                            <legend className="block text-[#686868] text-[13px] font-medium mb-1">Send Code To</legend>

                            {/* Option 1: Email */}
                            {(() => {
                                const hasEmail = Boolean(user?.email);
                                let emailContainerStyle = 'border-[#e4e4e6] bg-white hover:border-[#b0b0b5] cursor-pointer';

                                if (!hasEmail) {
                                    emailContainerStyle = 'opacity-50 bg-[#f7f7f8] border-[#e4e4e6] cursor-not-allowed';
                                } else if (selectedChannel === 'EMAIL') {
                                    emailContainerStyle = 'border-[#059669] bg-[#059669]/5 cursor-pointer';
                                }

                                return (
                                    <label
                                        className={`flex items-center justify-between p-3.5 border rounded-[12px] transition-all ${emailContainerStyle}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-[#f4f4f5] rounded-lg">
                                                <Mail className="w-5 h-5 text-[#008F62]" />
                                            </div>
                                            <div>
                                                <p className="text-[13px] font-medium text-[#1e1e1e]">Email Address</p>
                                                <p className="text-[12px] text-[#686868]">
                                                    {hasEmail ? maskedEmail : 'Not available'}
                                                </p>
                                            </div>
                                        </div>
                                        <input
                                            type="radio"
                                            name="deliveryChannel"
                                            value="EMAIL"
                                            disabled={!hasEmail}
                                            checked={selectedChannel === 'EMAIL' && hasEmail}
                                            onChange={() => setSelectedChannel('EMAIL')}
                                            className="accent-[#059669] w-4 h-4 cursor-pointer disabled:cursor-not-allowed"
                                        />
                                    </label>
                                );
                            })()}

                            {/* Option 2: SMS / Phone */}
                            {(() => {
                                const userPhone = user?.phone_number ?? '';
                                const hasPhone = Boolean(userPhone);
                                let smsContainerStyle = 'border-[#e4e4e6] bg-white hover:border-[#b0b0b5] cursor-pointer';

                                if (!hasPhone) {
                                    smsContainerStyle = 'opacity-50 bg-[#f7f7f8] border-[#e4e4e6] cursor-not-allowed';
                                } else if (selectedChannel === 'SMS') {
                                    smsContainerStyle = 'border-[#059669] bg-[#059669]/5 cursor-pointer';
                                }

                                return (
                                    <label
                                        className={`flex items-center justify-between p-3.5 border rounded-[12px] transition-all ${smsContainerStyle}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-[#f4f4f5] rounded-lg">
                                                <Smartphone className="w-5 h-5 text-[#008F62]" />
                                            </div>
                                            <div>
                                                <p className="text-[13px] font-medium text-[#1e1e1e]">Phone Number</p>
                                                <p className="text-[12px] text-[#686868]">
                                                    {hasPhone ? maskedPhone : 'Not available'}
                                                </p>
                                            </div>
                                        </div>
                                        <input
                                            type="radio"
                                            name="deliveryChannel"
                                            value="SMS"
                                            disabled={!hasPhone}
                                            checked={selectedChannel === 'SMS' && hasPhone}
                                            onChange={() => setSelectedChannel('SMS')}
                                            className="accent-[#059669] w-4 h-4 cursor-pointer disabled:cursor-not-allowed"
                                        />
                                    </label>
                                );
                            })()}
                        </fieldset>

                        <div className="flex gap-2 mt-4">
                            <button
                                type="button"
                                onClick={() => setStep('ENTER_OLD_PIN')}
                                className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                            >
                                Back
                            </button>
                            <button
                                type="button"
                                onClick={() => void handleSendVerificationCode()}
                                disabled={
                                    submitting ||
                                    (selectedChannel === 'EMAIL' && !user?.email) ||
                                    (selectedChannel === 'SMS' && !(user?.phone_number ?? ''))
                                }
                                className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submitting ? 'Sending…' : 'Continue'}
                            </button>
                        </div>
                    </>
                )}

                {/* STEP 2B: Forgot PIN - Email Prompt */}
                {step === 'FORGOT_PIN_EMAIL' && (
                <>
                    <div className="flex flex-col items-center py-4 text-center">
                        <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                            <Lock className="w-6 h-6 text-[#008F62]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Forgot your Wallet PIN?</h2>
                        <p className="text-[#686868] text-[13px] mt-1 max-w-[320px]">
                            We&apos;ll send a verification code to your registered email address so you can create a new Wallet PIN.
                        </p>
                    </div>

                    <div className="bg-[#FCFCFC] -mx-4 p-4 my-2">
                        <label htmlFor='email' className="block text-[#686868] text-[13px] font-medium mb-2">Registered Email</label>
                        <input
                            type="text"
                            id='email'
                            disabled
                            value={maskedEmail}
                            className="w-full px-4 py-3 border border-[#e4e4e6] bg-[#f7f7f8] rounded-[12px] text-[13px] text-[#686868] cursor-not-allowed"
                        />
                    </div>

                    <div className="flex gap-2 mt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleSendVerificationCode()}
                            disabled={submitting}
                            className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                        >
                            {submitting ? 'Sending…' : 'Send Verification Code'}
                        </button>
                    </div>
                </>
                )}

                {/* STEP 3: Verify OTP */}
                {step === 'VERIFY_OTP' && (
                <>
                    <div className="flex flex-col items-center py-4 text-center">
                        <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                            <Smartphone className="w-6 h-6 text-[#008F62]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Verification Code Sent</h2>
                        <p className="text-[#686868] text-[13px] mt-1 max-w-[320px]">
                            We&apos;ve sent a 6 digit verification code to{' '}
                            <span className="font-semibold text-[#1e1e1e]">
                                {selectedChannel === 'EMAIL' ? maskedEmail : maskedPhone}
                            </span>.
                        </p>
                        </div>

                        <div className="bg-[#FCFCFC] -mx-4 p-4 my-2">
                            <p className="block text-[#686868] text-[13px] font-medium mb-3">Verification Code</p>
                            <div className="flex justify-between gap-2">
                                {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={(el) => {
                                    otpInputRefs.current[index] = el;
                                    }}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handleOtpChange(index, e.target.value)}
                                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                    className="w-12 h-12 text-center text-[18px] font-semibold text-[#1e1e1e] border border-[#e4e4e6] rounded-[12px] bg-white outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                />
                                ))}
                            </div>

                            <div className="mt-3 text-[13px] text-[#686868]">
                                {isTimerActive ? (
                                <span>Resend code in 00:{resendTimer < 10 ? `0${resendTimer}` : resendTimer}</span>
                                ) : (
                                <span>
                                    Didn&apos;t receive the code?{' '}
                                    <button
                                    type="button"
                                    onClick={() => void handleSendVerificationCode()}
                                    className="text-[#059669] font-medium hover:underline"
                                    >
                                    Resend Code
                                    </button>
                                </span>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleVerifyOtp()}
                            disabled={otp.join('').length < 6 || submitting}
                            className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Verifying…' : 'Verify Code'}
                        </button>
                    </div>
                </>
                )}

                {/* STEP 4: Create New PIN */}
                {step === 'CREATE_NEW_PIN' && (
                <>
                    <div className="flex flex-col items-center py-4 text-center">
                        <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                            <Lock className="w-6 h-6 text-[#008F62]" />
                            </div>
                        </div>
                        <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Create New Wallet PIN</h2>
                        <p className="text-[#686868] text-[13px] mt-1">Choose a new PIN to secure your wallet transactions</p>
                    </div>

                    <div className="bg-[#FCFCFC] -mx-4 p-4 my-2 space-y-4">
                        <div>
                            <label htmlFor="newPin" className="block text-[#686868] text-[13px] font-medium mb-2">New Wallet PIN</label>
                            <input
                            type="password"
                            maxLength={4}
                            inputMode="numeric"
                            id="newPin"
                            value={newPin}
                            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter new 4 digit PIN"
                            className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                            />
                        </div>

                        <div>
                            <label htmlFor="confirmPin" className="block text-[#686868] text-[13px] font-medium mb-2">Confirm New Wallet PIN</label>
                            <input
                            type="password"
                            maxLength={4}
                            inputMode="numeric"
                            id="confirmPin"
                            value={confirmPin}
                            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="Re-enter your new PIN"
                            className="w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] text-[#1e1e1e] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 mt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleSetNewPin()}
                            disabled={newPin.length < 4 || confirmPin.length < 4 || submitting}
                            className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Updating…' : 'Change PIN'}
                        </button>
                    </div>
                </>
                )}

                {/* STEP 5: Success Step */}
                {step === 'SUCCESS' && (
                <div className="flex flex-col items-center py-6 text-center">
                    <div className="flex size-[55px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.532px_rgba(34,255,185,0.05)] mb-4">
                        <CheckCircle2 className="size-6 text-[#008f62]" strokeWidth={2} />
                    </div>

                    <h2 className="text-[18px] font-semibold text-[#1e1e1e]">Wallet PIN Changed</h2>
                    <p className="text-[13px] text-[#686868] mt-2 max-w-[300px]">
                        Your Wallet PIN has been successfully updated. Use your new PIN to authorize future wallet transactions.
                    </p>

                    <button
                    type="button"
                    onClick={handleClose}
                    className="w-full mt-6 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)]"
                    >
                        Done
                    </button>
                </div>
                )}
            </div>
        </Modal>
    );
};

export default ChangeWalletPinModal;