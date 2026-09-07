import { CheckCircle2, Lock, Mail, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Eye_Off_Icon, Eye_Open_Icon, Password_Icon } from '@/assets/images';
import { sharedApis } from '@/services/shared';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type PaymentMode = 'change' | 'forgot';
type ForgotStep = 'SELECT_CHANNEL' | 'VERIFY_OTP' | 'CREATE_NEW_PIN' | 'SUCCESS';
type DeliveryChannel = 'EMAIL' | 'SMS';

interface SecretFieldProps {
    id: string;
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    inputMode?: 'text' | 'numeric';
    autoComplete?: string;
}

const SecretField = ({
    id,
    label,
    placeholder,
    value,
    onChange,
    inputMode = 'numeric',
    autoComplete = 'off',
}: SecretFieldProps) => {
    const [visible, setVisible] = useState(false);

    return (
        <div className="flex w-full flex-col gap-2">
            <label htmlFor={id} className="text-[13px] leading-[1.2] text-[#686868]">
                {label}
            </label>
            <div className="relative">
                <img
                    src={Password_Icon}
                    alt=""
                    className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2"
                />
                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    inputMode={inputMode}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full rounded-[12px] border border-[#e4e4e6] bg-white p-4 pl-10 pr-10 text-[13px] text-[#1e1e1e] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] placeholder:text-[#b9b9b9] focus:border-[#059669] focus:outline-none"
                />
                <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={visible ? 'Hide value' : 'Show value'}
                >
                    <img
                        src={visible ? Eye_Off_Icon : Eye_Open_Icon}
                        alt=""
                        className="size-3.5"
                    />
                </button>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

const obfuscateEmail = (email: string): string => {
    if (!email.includes('@')) return 'N/A';
    const [local, domain] = email.split('@');
    return `${local.slice(0, 1)}*****@${domain}`;
};

const obfuscatePhone = (phone: string): string => {
    if (!phone || phone.length < 4) return '******';
    return `******${phone.slice(-2)}`;
};

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

interface PaymentTabProps {
    walletId?: number;
}

export const PaymentTab = ({ walletId = 0 }: PaymentTabProps) => {
    const [mode, setMode] = useState<PaymentMode>('change');
    const [forgotStep, setForgotStep] = useState<ForgotStep>('SELECT_CHANNEL');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Common Form States
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    
    // OTP / Token States
    const [selectedChannel, setSelectedChannel] = useState<DeliveryChannel>('EMAIL');
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [resetToken, setResetToken] = useState<string | null>(null);

    // Timer
    const [resendTimer, setResendTimer] = useState(58);
    const [isTimerActive, setIsTimerActive] = useState(false);

    const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';
    const user = useSelector(selectUser);

    const maskedEmail = obfuscateEmail(user?.email ?? '');
    const maskedPhone = obfuscatePhone(user?.phone_number ?? '');

    // Reset All State
    const resetForm = useCallback(() => {
        setCurrentPin('');
        setNewPin('');
        setConfirmPin('');
        setOtp(['', '', '', '', '', '']);
        setResetToken(null);
        setForgotStep('SELECT_CHANNEL');
        setIsTimerActive(false);
        setResendTimer(58);
    }, []);

    const handleModeSwitch = (newMode: PaymentMode) => {
        setMode(newMode);
        resetForm();
    };

    // OTP Countdown Timer
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isTimerActive && resendTimer > 0) {
            interval = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
        } else if (resendTimer === 0) {
            setIsTimerActive(false);
        }
        return () => clearInterval(interval);
    }, [isTimerActive, resendTimer]);

    /* ------------------------------------------------------------------ */
    /*  Handlers                                                          */
    /* ------------------------------------------------------------------ */

    // 1. Direct Change PIN Submission
    const handleDirectChangePin = async () => {
        if (!currentPin.trim()) {
            toast.error('Please enter your current payment PIN.');
            return;
        }
        if (!newPin.trim() || !confirmPin.trim()) {
            toast.error('Please enter and confirm your new payment PIN.');
            return;
        }
        if (newPin.trim() !== confirmPin.trim()) {
            toast.error('New PIN and confirmation PIN do not match.');
            return;
        }

        setIsSubmitting(true);
        try {
            // First validate current PIN to obtain token
            const valRes = await sharedApis.validateWalletPin({
                businessCode,
                userId: user?.id,
                payload: { walletId, pin: currentPin },
            });

            if (!valRes.succeeded || !valRes.data?.token) {
                toast.error(valRes.message || 'Incorrect current PIN entered.');
                return;
            }

            // Update with token
            const updateRes = await sharedApis.updateWalletPin({
                businessCode,
                userId: user?.id,
                payload: {
                    walletId,
                    newPin,
                    confirmNewPin: confirmPin,
                    token: valRes.data.token,
                },
            });

            if (updateRes.succeeded) {
                toast.success(updateRes.message || 'Payment PIN updated successfully');
                resetForm();
            } else {
                toast.error(updateRes.message || 'Failed to update PIN.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            toast.error(errorObj.response?.data?.message ?? 'Failed to update payment PIN.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // 2. Request OTP Code (Forgot PIN)
    const handleSendOtp = async () => {
        setIsSubmitting(true);
        try {
            const res = await sharedApis.sendPinResetOtp({
                businessCode,
                userId: user?.id,
                channel: selectedChannel,
            });

            if (res.succeeded) {
                toast.success(res.message || `Verification code sent via ${selectedChannel === 'EMAIL' ? 'email' : 'SMS'}.`);
                setForgotStep('VERIFY_OTP');
                setResendTimer(58);
                setIsTimerActive(true);
            } else {
                toast.error(res.message || 'Failed to send verification code.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            toast.error(errorObj.response?.data?.message ?? 'Network error. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // 3. Verify OTP (Forgot PIN)
    const handleVerifyOtp = async () => {
        const otpCode = otp.join('');
        if (otpCode.length < 6) {
            toast.error('Please enter the full 6-digit code');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await sharedApis.verifyPinResetOtp({
                businessCode,
                userId: user?.id,
                payload: { otp: otpCode },
            });

            if (res.succeeded && res.data?.token) {
                setResetToken(res.data.token);
                setForgotStep('CREATE_NEW_PIN');
            } else {
                toast.error(res.message || 'Invalid verification code.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            toast.error(errorObj.response?.data?.message ?? 'Verification failed. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // 4. Set New PIN (Forgot PIN flow)
    const handleResetPinSubmit = async () => {
        if (!newPin.trim() || !confirmPin.trim()) {
            toast.error('Please enter and confirm your new payment PIN.');
            return;
        }
        if (newPin.trim() !== confirmPin.trim()) {
            toast.error('New PIN and confirmation PIN do not match.');
            return;
        }
        if (!resetToken) {
            toast.error('Session expired. Please restart the process.');
            resetForm();
            return;
        }

        setIsSubmitting(true);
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
                setForgotStep('SUCCESS');
                toast.success(res.message || 'Payment PIN reset successfully.');
            } else {
                toast.error(res.message || 'Failed to reset PIN.');
            }
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: { message?: string } } };
            toast.error(errorObj.response?.data?.message ?? 'Unable to update PIN. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // OTP Field Handlers
    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);

        if (value && index < 5) {
            const nextInput = document.getElementById(`otp-input-${index + 1}`);
            nextInput?.focus();
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            const prevInput = document.getElementById(`otp-input-${index - 1}`);
            prevInput?.focus();
        }
    };

    return (
        <div className="overflow-hidden rounded-[16px] border border-[#e4e4e6] bg-[#fefefe] shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
            <div className="border-b border-[#e8e8ec] bg-[#f8f8f8] px-6 py-3.5">
                <p className="text-[13px] font-medium leading-[1.2] text-[#989898]">Payment Settings</p>
            </div>

            <div className="flex flex-col gap-4 px-4 pt-4">
                <p className="text-[13px] leading-[1.2] text-[#686868]">
                    Protect your account and personal information
                </p>

                {/* Mode Selector Tabs */}
                <div className="flex gap-2 rounded-[12px] border border-[#e9e9e9] bg-[#f7f7f7] p-1">
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('change')}
                        className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                            mode === 'change'
                                ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                                : 'text-[#686868]'
                        }`}
                    >
                        Change Payment PIN
                    </button>
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('forgot')}
                        className={`flex flex-1 items-center justify-center rounded-[10px] p-2 text-[13px] ${
                            mode === 'forgot'
                                ? 'border border-[#ececf0] bg-white text-[#1e1e1e]'
                                : 'text-[#686868]'
                        }`}
                    >
                        Forgot Payment PIN
                    </button>
                </div>

                {/* MODE 1: CHANGE PIN */}
                {mode === 'change' && (
                    <>
                        <SecretField
                            id="current-payment-pin"
                            label="Payment PIN"
                            placeholder="Enter your payment pin"
                            value={currentPin}
                            onChange={setCurrentPin}
                        />
                        <SecretField
                            id="new-payment-pin"
                            label="New Payment PIN"
                            placeholder="Enter new payment pin"
                            value={newPin}
                            onChange={setNewPin}
                        />
                        <SecretField
                            id="confirm-payment-pin"
                            label="Confirm New Payment PIN"
                            placeholder="Confirm new payment pin"
                            value={confirmPin}
                            onChange={setConfirmPin}
                        />
                    </>
                )}

                {/* MODE 2: FORGOT PIN FLOW */}
                {mode === 'forgot' && (
                    <>
                        {/* STEP A: Select Delivery Channel */}
                        {forgotStep === 'SELECT_CHANNEL' && (
                            <div className="space-y-3 pt-2">
                                <label className="block text-[13px] font-medium text-[#686868]">
                                    Select where you would like to receive your verification code:
                                </label>

                                {/* Email Option */}
                                {(() => {
                                    const hasEmail = Boolean(user?.email);
                                    return (
                                        <label
                                            className={`flex items-center justify-between p-3.5 border rounded-[12px] transition-all ${
                                                !hasEmail
                                                    ? 'opacity-50 bg-[#f7f7f8] border-[#e4e4e6] cursor-not-allowed'
                                                    : selectedChannel === 'EMAIL'
                                                    ? 'border-[#059669] bg-[#059669]/5 cursor-pointer'
                                                    : 'border-[#e4e4e6] bg-white hover:border-[#b0b0b5] cursor-pointer'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-[#f4f4f5] rounded-lg">
                                                    <Mail className="w-4 h-4 text-[#008F62]" />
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
                                                name="channel"
                                                disabled={!hasEmail}
                                                checked={selectedChannel === 'EMAIL' && hasEmail}
                                                onChange={() => setSelectedChannel('EMAIL')}
                                                className="accent-[#059669] w-4 h-4"
                                            />
                                        </label>
                                    );
                                })()}

                                {/* SMS Option */}
                                {(() => {
                                    const hasPhone = Boolean(user?.phone_number);
                                    return (
                                        <label
                                            className={`flex items-center justify-between p-3.5 border rounded-[12px] transition-all ${
                                                !hasPhone
                                                    ? 'opacity-50 bg-[#f7f7f8] border-[#e4e4e6] cursor-not-allowed'
                                                    : selectedChannel === 'SMS'
                                                    ? 'border-[#059669] bg-[#059669]/5 cursor-pointer'
                                                    : 'border-[#e4e4e6] bg-white hover:border-[#b0b0b5] cursor-pointer'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-[#f4f4f5] rounded-lg">
                                                    <Smartphone className="w-4 h-4 text-[#008F62]" />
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
                                                name="channel"
                                                disabled={!hasPhone}
                                                checked={selectedChannel === 'SMS' && hasPhone}
                                                onChange={() => setSelectedChannel('SMS')}
                                                className="accent-[#059669] w-4 h-4"
                                            />
                                        </label>
                                    );
                                })()}
                            </div>
                        )}

                        {/* STEP B: Verify OTP Code */}
                        {forgotStep === 'VERIFY_OTP' && (
                            <div className="space-y-3 pt-2">
                                <p className="text-[13px] text-[#686868]">
                                    Enter the 6-digit verification code sent to{' '}
                                    <span className="font-semibold text-[#1e1e1e]">
                                        {selectedChannel === 'EMAIL' ? maskedEmail : maskedPhone}
                                    </span>
                                </p>

                                <div className="flex justify-between gap-2 py-2">
                                    {otp.map((digit, index) => (
                                        <input
                                            key={index}
                                            id={`otp-input-${index}`}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            className="w-11 h-11 text-center text-[16px] font-semibold text-[#1e1e1e] border border-[#e4e4e6] rounded-[12px] bg-white outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]"
                                        />
                                    ))}
                                </div>

                                <div className="text-[13px] text-[#686868]">
                                    {isTimerActive ? (
                                        <span>Resend code in 00:{resendTimer < 10 ? `0${resendTimer}` : resendTimer}</span>
                                    ) : (
                                        <span>
                                            Didn&apos;t receive code?{' '}
                                            <button
                                                type="button"
                                                onClick={() => void handleSendOtp()}
                                                className="text-[#059669] font-medium hover:underline"
                                            >
                                                Resend Code
                                            </button>
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* STEP C: Create New PIN */}
                        {forgotStep === 'CREATE_NEW_PIN' && (
                            <>
                                <SecretField
                                    id="reset-new-pin"
                                    label="New Payment PIN"
                                    placeholder="Enter new payment pin"
                                    value={newPin}
                                    onChange={setNewPin}
                                />
                                <SecretField
                                    id="reset-confirm-pin"
                                    label="Confirm New Payment PIN"
                                    placeholder="Confirm new payment pin"
                                    value={confirmPin}
                                    onChange={setConfirmPin}
                                />
                            </>
                        )}

                        {/* STEP D: Success State */}
                        {forgotStep === 'SUCCESS' && (
                            <div className="flex flex-col items-center py-6 text-center">
                                <div className="flex size-[50px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1)] mb-3">
                                    <CheckCircle2 className="size-6 text-[#008f62]" strokeWidth={2} />
                                </div>
                                <p className="text-[15px] font-semibold text-[#1e1e1e]">Payment PIN Reset Successfully</p>
                                <p className="text-[13px] text-[#686868] mt-1">
                                    You can now use your new payment PIN to authorize transactions.
                                </p>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center px-6 pb-6 pt-6 gap-3">
                {mode === 'change' && (
                    <button
                        type="button"
                        onClick={() => void handleDirectChangePin()}
                        disabled={isSubmitting}
                        className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSubmitting ? 'Updating...' : 'Update PIN'}
                    </button>
                )}

                {mode === 'forgot' && (
                    <>
                        {forgotStep === 'SELECT_CHANNEL' && (
                            <button
                                type="button"
                                onClick={() => void handleSendOtp()}
                                disabled={
                                    isSubmitting ||
                                    (selectedChannel === 'EMAIL' && !user?.email) ||
                                    (selectedChannel === 'SMS' && !user?.phone_number)
                                }
                                className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? 'Sending Code...' : 'Request Code'}
                            </button>
                        )}

                        {forgotStep === 'VERIFY_OTP' && (
                            <button
                                type="button"
                                onClick={() => void handleVerifyOtp()}
                                disabled={otp.join('').length < 6 || isSubmitting}
                                className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? 'Verifying...' : 'Verify OTP'}
                            </button>
                        )}

                        {forgotStep === 'CREATE_NEW_PIN' && (
                            <button
                                type="button"
                                onClick={() => void handleResetPinSubmit()}
                                disabled={isSubmitting}
                                className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? 'Resetting PIN...' : 'Reset PIN'}
                            </button>
                        )}

                        {forgotStep === 'SUCCESS' && (
                            <button
                                type="button"
                                onClick={() => handleModeSwitch('change')}
                                className="rounded-[16px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#686868] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] hover:bg-[#f8f8f8]"
                            >
                                Back to Change PIN
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default PaymentTab;