/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { CheckCircle2, ChevronDown, Loader2, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { WalletStackIcon, PencilEdit02Icon, Wallet02Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import ValidatedInput from '@/components/ui/ValidatedInput';
import type { CreateFarmerWalletPayload } from '@/services/farmer/type';
import { sharedApis } from '@/services/shared';
import { UserProfileResponse, WalletListItem, WalletProvider } from '@/services/shared/type';
import { selectActiveOrganizationCode, selectActiveRole, selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { getBvnValidationMessage, getNinValidationMessage, isNinBvnComplete, normalizeNinBvnInput, sanitizeNinBvnDigits } from '@/utils/ninBvn';
import { sanitizePhoneNumber, getPhoneNumberValidationMessage, validatePhoneNumber } from '@/utils/phoneNumber';
import { validateFullName } from '@/utils/profile';
import { getWalletProviderIconSrc } from '@/utils/wallets';


function formatCreateWalletError(error: unknown): string {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const ax = error as {
    response?: { data?: { errors?: Record<string, string[]>; title?: string; message?: string } };
    message?: string;
  };

  const errors = ax.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const messages = Object.values(errors).flat().filter(Boolean);
    if (messages.length > 0) return messages.join(' ');
  }

  if (ax.response?.data?.title) return ax.response.data.title;
  if (ax.response?.data?.message) return ax.response.data.message;
  if (ax.message) return ax.message;

  return 'Failed to create wallet. Please try again.';
}

/** Pulls a `succeeded` flag + `message` off a loosely-typed API envelope. */
function readApiEnvelope(res: unknown): { succeeded: boolean; message?: string } {
  const body = res as { succeeded?: boolean; message?: string; data?: { isValid?: boolean; valid?: boolean } } | undefined;
  const dataValidity = body?.data?.isValid ?? body?.data?.valid;
  const succeeded = typeof dataValidity === 'boolean' ? dataValidity : body?.succeeded !== false;
  return { succeeded, message: body?.message };
}

const PIN_LENGTH = 4;
const PIN_REVEAL_MS = 500;
const OTP_LENGTH = 6;

type VerificationStatus = 'idle' | 'verifying' | 'verified' | 'invalid';

interface PinBoxesProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly ariaLabel: string;
}

/** 4-digit PIN input that briefly shows the digit just typed before masking it. */
function PinBoxes({ value, onChange, ariaLabel }: PinBoxesProps) {
  const [revealIndex, setRevealIndex] = useState<number | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeIndex = Math.min(value.length, PIN_LENGTH - 1);

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH);
    const isAddingDigit = digits.length > value.length;
    onChange(digits);

    if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current);

    if (isAddingDigit && digits.length > 0) {
      const idx = digits.length - 1;
      setRevealIndex(idx);
      revealTimeoutRef.current = setTimeout(() => {
        setRevealIndex(null);
      }, PIN_REVEAL_MS);
    } else {
      setRevealIndex(null);
    }
  };

  return (
    <div className="relative w-fit">
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        maxLength={PIN_LENGTH}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
      <div className="pointer-events-none flex gap-2">
        {Array.from({ length: PIN_LENGTH }, (_, i) => `pin-box-${i}`).map((boxKey, i) => {
          const char = value[i];
          const isRevealed = i === revealIndex && char !== undefined;
          const isActive = isFocused && i === activeIndex;

          // Resolve border styling without nesting ternaries
          let borderClass = 'border-[#e4e4e6]';
          if (isActive) {
            borderClass = 'border-[#059669] ring-2 ring-[#059669]/30';
          } else if (char !== undefined) {
            borderClass = 'border-[#059669]';
          }

          let displayValue = '';
          if (char !== undefined) {
            displayValue = isRevealed ? char : '•';
          }

          return (
            <div
              key={boxKey}
              className={`flex h-12 w-12 items-center justify-center rounded-[12px] border text-[16px] font-medium text-[#1e1e1e] transition-shadow ${borderClass}`}
            >
              {displayValue}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface OtpBoxesProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly ariaLabel: string;
}

/** 6-digit OTP input rendered as individual boxes (digits stay visible, unlike PinBoxes). */
function OtpBoxes({ value, onChange, ariaLabel }: OtpBoxesProps) {
  const [isFocused, setIsFocused] = useState(false);
  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    onChange(digits);
  };

  return (
    <div className="relative w-full">
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        maxLength={OTP_LENGTH}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
      <div className="pointer-events-none grid grid-cols-6 gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, i) => `otp-box-${i}`).map((boxKey, i) => {
          const char = value[i];
          const isActive = isFocused && i === activeIndex;

          let borderClass = 'border-[#e4e4e6]';
          if (isActive) {
            borderClass = 'border-[#059669] ring-2 ring-[#059669]/30';
          } else if (char !== undefined) {
            borderClass = 'border-[#059669]';
          }

          return (
            <div
              key={boxKey}
              className={`flex h-12 items-center justify-center rounded-[12px] border text-[16px] font-medium text-[#1e1e1e] transition-shadow ${borderClass}`}
            >
              {char ?? ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Small inline status line shown under an NIN/BVN field while it verifies. */
function VerificationStatusLine({ status }: Readonly<{ status: VerificationStatus }>) {
  if (status === 'verifying') {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#686868]">
        <Loader2 className="h-3 w-3 animate-spin" /> Verifying…
      </p>
    );
  }
  if (status === 'verified') {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#059669]">
        <CheckCircle2 className="h-3 w-3" /> Verified
      </p>
    );
  }
  if (status === 'invalid') {
    return <p className="mt-1.5 text-[12px] text-red-500">Could not verify. Please check and try again.</p>;
  }
  return null;
}

interface CreateWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateWalletModal = ({ isOpen, onClose, onSuccess }: CreateWalletModalProps) => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode) ?? (import.meta.env.VITE_BSCD as string | undefined) ?? '';
  const user = useSelector(selectUser);
  const activeRole = useSelector(selectActiveRole)?.toLowerCase();
  const organizationCode = useSelector(selectActiveOrganizationCode);

  const [step, setStep] = useState(1);
  const [provider, setProvider] = useState<{ providerId?: number; code: string; name: string } | null>(null);
  const [providerDropdownOpen, setProviderDropdownOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [nin, setNin] = useState('');
  const [bvn, setBvn] = useState('');
  const [dob, setDob] = useState('');
  const [transactionPin, setTransactionPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successDetails, setSuccessDetails] = useState<{ accountName?: string; walletAccountNumber?: string } | null>(null);
  const [walletProviders, setWalletProviders] = useState<WalletProvider[]>([]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [createdWalletId, setCreatedWalletId] = useState<string | null>(null); 

  // NIN / BVN inline verification
  const [ninVerification, setNinVerification] = useState<VerificationStatus>('idle');
  const [bvnVerification, setBvnVerification] = useState<VerificationStatus>('idle');
  // Values as loaded from the profile — used to treat profile-sourced NIN/BVN as already verified.
  const initialNinRef = useRef<string>('');
  const initialBvnRef = useRef<string>('');
  const prevIsOpenRef = useRef(false);

  const autofilledFieldsRef = useRef<Set<'fullName' | 'phone' | 'nin' | 'bvn'>>(new Set());
  const [step2ValidationForced, setStep2ValidationForced] = useState(false);

  // Phone verification + OTP modal
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  const isEtranzactProvider = ((): boolean => {
    if (!provider) return false;
    const code = provider.code?.toUpperCase() ?? '';
    const name = provider.name?.toUpperCase() ?? '';
    return code.includes('ETRANZACT') || code.includes('ETRANSACT') || name.includes('ETRANZACT') || name.includes('ETRANSACT');
  })();

  /**
   * Re-fetches the user's wallets after a successful create and finds the one
   * matching the provider we just created a wallet for, so we can link straight
   * to it. Prefers matching by walletProviderId; falls back to a case-insensitive
   * providerName match if the id isn't available. Returns null (and goToWallet()
   * just navigates without an id) if nothing matches or the call fails.
   */
  const fetchCreatedWalletId = async (
    createdProvider: { providerId?: number; code: string; name: string }
  ): Promise<string | null> => {
    if (!user?.id || !businessCode) return null;

    try {
      const res = await sharedApis.getUserWallets({
        userId: user.id,
        businessCode,
      });

      const wallets = res?.data ?? [];

      let match: WalletListItem | undefined;
      if (typeof createdProvider.providerId === 'number') {
        match = wallets.find((w) => w.walletProviderId === createdProvider.providerId);
      }
      if (!match) {
        const targetName = createdProvider.name.trim().toUpperCase();
        match = wallets.find((w) => w.providerName?.trim().toUpperCase() === targetName);
      }

      return match ? String(match.id) : null;
    } catch (error) {
      console.error('Fetch user wallets error:', error);
      return null;
    }
  };

  const applyProfileDefaults = useCallback((profile: UserProfileResponse | null) => {
    autofilledFieldsRef.current.clear();

    if (profile?.phone) {
      setPhone(profile.phone);
      autofilledFieldsRef.current.add('phone');
    }
    if (profile?.name) {
      setFullName(profile.name);
      autofilledFieldsRef.current.add('fullName');
    }
    if (profile?.nin) {
      const sanitizedNin = sanitizeNinBvnDigits(profile.nin);
      setNin(sanitizedNin);
      initialNinRef.current = sanitizedNin;
      autofilledFieldsRef.current.add('nin');
    }
    if (profile?.bvn) {
      const sanitizedBvn = sanitizeNinBvnDigits(profile.bvn);
      setBvn(sanitizedBvn);
      initialBvnRef.current = sanitizedBvn;
      autofilledFieldsRef.current.add('bvn');
    }
    setPhoneVerified(Boolean(profile?.isPhoneVerified));
  }, []);

  useEffect(() => {
    const loadProviders = async () => {
      if (!businessCode) {
        setWalletProviders([]);
        return;
      }
      try {
        const res = await sharedApis.getWalletProviders({ businessCode: businessCode });
        const list = res.data?.map((item) => item.walletProvider) ?? [];
        setWalletProviders(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error('Fetch wallet providers error:', error);
        toast.error('Failed to fetch wallet providers. Please try again.');
        setWalletProviders([]);
      }
    };

    const loadProfile = async () => {
      if (!businessCode) {
        setUserProfile(null);
        return;
      }
      try {
        const res = await sharedApis.getUserProfile({ userId: user?.id ?? '' });
        const profile = res.data ?? null;
        setUserProfile(profile);
        if (profile?.phone) setPhone(profile.phone);
        if (profile?.name) setFullName(profile.name);
        // Sanitize profile-sourced NIN/BVN the same way typed input is sanitized,
        // otherwise stray formatting can make isNinBvnComplete() fail on load.
        setUserProfile(profile);
        applyProfileDefaults(profile);
      } catch (error) {
        console.error('Fetch profile error:', error);
        toast.error('Failed to fetch profile. Please try again.');
        setUserProfile(null);
      }
    };
    void loadProfile();
    void loadProviders();
  }, [businessCode, user?.id]);

  // Verify NIN automatically once it reaches 11 valid digits.
  useEffect(() => {
    if (!businessCode || !user?.id) return;
    if (!isNinBvnComplete(nin)) {
      setNinVerification('idle');
      return;
    }
    if (userProfile?.isNinVerified) {
      setNinVerification('verified');
      return;
    }
    let cancelled = false;
    const verify = async () => {
      setNinVerification('verifying');
      try {
        const res = await sharedApis.verifyProfileNin({
          userId: user.id,
          businessCode,
          number: normalizeNinBvnInput(nin),
        });
        const { succeeded, message } = readApiEnvelope(res);
        if (cancelled) return;
        setNinVerification(succeeded ? 'verified' : 'invalid');
        if (!succeeded) toast.error(message ?? 'NIN could not be verified.');
      } catch (error) {
        if (cancelled) return;
        setNinVerification('invalid');
        toast.error(formatCreateWalletError(error));
      }
    };
    void verify();
    return () => {
      cancelled = true;
    };
  }, [nin, businessCode, user?.id, userProfile?.isNinVerified, step]);

  // Verify BVN automatically once it reaches 11 valid digits (Etranzact providers only).
  useEffect(() => {
    if (!businessCode || !user?.id) return;
    if (!isEtranzactProvider || !isNinBvnComplete(bvn)) {
      setBvnVerification('idle');
      return;
    }
    // Unmodified value from the user's profile is already verified — skip the API call.
    // if (bvn === initialBvnRef.current) {
    if (userProfile?.isBvnVerified) {
      setBvnVerification('verified');
      return;
    }
    let cancelled = false;
    const verify = async () => {
      setBvnVerification('verifying');
      try {
        const res = await sharedApis.verifyProfileBvn({
          userId: user?.id ?? '',
          businessCode,
          number: normalizeNinBvnInput(bvn),
        });
        const { succeeded, message } = readApiEnvelope(res);
        if (cancelled) return;
        setBvnVerification(succeeded ? 'verified' : 'invalid');
        if (!succeeded) toast.error(message ?? 'BVN could not be verified.');
      } catch (error) {
        if (cancelled) return;
        setBvnVerification('invalid');
        toast.error(formatCreateWalletError(error));
      }
    };
    void verify();
    return () => {
      cancelled = true;
    };

  }, [bvn, isEtranzactProvider, businessCode, user?.id, userProfile?.isBvnVerified, step]);

  const reset = useCallback(() => {
    setIsSuccessModalOpen(false);
    setStep(1);
    setProvider(null);
    setPhone('');
    setFullName('');
    setNin('');
    setBvn('');
    setDob('');
    setTransactionPin('');
    setConfirmPin('');
    setIsDefault(false);
    setSubmitting(false);
    setSuccessDetails(null);
    setCreatedWalletId(null);
    setProviderDropdownOpen(false);
    setNinVerification('idle');
    setBvnVerification('idle');
    setPhoneVerified(false);
    setSendingOtp(false);
    setOtpModalOpen(false);
    setOtpValue('');
    setVerifyingOtp(false);
    setResendingOtp(false);
    // Clear remembered profile values so a fresh entry isn't mistaken for pre-verified.
    initialNinRef.current = '';
    initialBvnRef.current = '';

    setStep2ValidationForced(false);
    autofilledFieldsRef.current.clear();
  }, []);

  /** Close the create drawer only (used after successful create so success modal keeps form state). */
  const closeDrawerOnly = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleClose = useCallback(() => {
    onClose();
    reset();
  }, [onClose, reset]);

  function verifyNIN(){
    if (isOpen && !prevIsOpenRef.current) {
      reset();
      if (userProfile?.phone) setPhone(userProfile.phone);
      if (userProfile?.name) setFullName(userProfile.name);
      if (userProfile?.nin) {
        const sanitizedNin = sanitizeNinBvnDigits(userProfile.nin);
        setNin(sanitizedNin);
        initialNinRef.current = sanitizedNin;
      }
      if (userProfile?.bvn) {
        const sanitizedBvn = sanitizeNinBvnDigits(userProfile.bvn);
        setBvn(sanitizedBvn);
        initialBvnRef.current = sanitizedBvn;
      }
      setPhoneVerified(Boolean(userProfile?.isPhoneVerified));
    }
  }

  useLayoutEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      reset();
      applyProfileDefaults(userProfile);
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, reset, userProfile, applyProfileDefaults]);

  const canContinueStep1 = !!provider;
  const pinOk = /^\d{4}$/.test(transactionPin.trim());
  const pinsMatch = pinOk && transactionPin.trim() === confirmPin.trim();

  // 1. Core validations using proper rules
  const phoneOk = validatePhoneNumber(phone, 'nigerian');
  const ninOk = isNinBvnComplete(nin) && ninVerification === 'verified';
  const bvnOk = !isEtranzactProvider || (isNinBvnComplete(bvn) && bvnVerification === 'verified');
  const fullNameOk = fullName.trim().split(' ').filter(Boolean).length >= 2;
  const dobOk = dob.trim().length > 0;
  const pinDetailsOk = pinOk && pinsMatch;

  // 2. Updated Step 2 evaluation logic
  const basicDetailsOk = phoneOk && fullNameOk && dobOk;
  const identityVerified = ninOk && bvnOk;

  const canContinueStep2 = basicDetailsOk && identityVerified && pinDetailsOk;

  const maskNinOrBvn = (value: string) => {
    if (value.length < 4) return value;
    return `*******${value.slice(-3)}`;
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    // Editing away from the number already on file invalidates whatever verification we had.
    setPhoneVerified(userProfile?.phone === value ? Boolean(userProfile?.isPhoneVerified) : false);
  };

  /** Continue from step 2: if the phone isn't verified yet, send an OTP and pause on the popup first. */
  const handleContinueStep2 = async () => {
    console.log('fullNameOk', fullNameOk,'basicDetailsOk', basicDetailsOk,'identityVerified', identityVerified,'pinDetailsOk', pinDetailsOk);
    if (!canContinueStep2 || sendingOtp) return;

    if (!phoneVerified) {
      if (!user?.id) return;
      setSendingOtp(true);
      try {
        const res = await sharedApis.requestPhoneOtp({
          userId: user.id,
          businessCode,
          number: phone.trim(),
        });
        const { succeeded, message } = readApiEnvelope(res);
        if (succeeded) {
          setOtpValue('');
          setOtpModalOpen(true);
        } else {
          toast.error(message ?? 'Failed to send verification code.');
        }
      } catch (error) {
        toast.error(formatCreateWalletError(error));
      } finally {
        setSendingOtp(false);
      }
      return;
    }

    setStep(3);
  };

  const handleVerifyOtp = async () => {
    if (!user?.id || otpValue.trim().length !== OTP_LENGTH || verifyingOtp) return;
    setVerifyingOtp(true);
    try {
      const res = await sharedApis.verifyPhoneOtp({ code: otpValue.trim(), userId: user.id });
      const { succeeded, message } = readApiEnvelope(res);
      if (succeeded) {
        setPhoneVerified(true);
        setOtpModalOpen(false);
        setOtpValue('');
        toast.success('Phone number verified.');
        setStep(3);
      } else {
        toast.error(message ?? 'Invalid verification code.');
      }
    } catch (error) {
      toast.error(formatCreateWalletError(error));
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!user?.id || resendingOtp) return;
    setResendingOtp(true);
    try {
      const res = await sharedApis.resendOtp({ userId: user.id, businessCode, otpTarget: 1 });
      const { succeeded, message } = readApiEnvelope(res);
      if (succeeded) {
        toast.success('Verification code resent.');
      } else {
        toast.error(message ?? 'Failed to resend code.');
      }
    } catch (error) {
      toast.error(formatCreateWalletError(error));
    } finally {
      setResendingOtp(false);
    }
  };

  const handleCreate = async () => {
    if (!provider || !user?.id) return;
    const ninErr = getNinValidationMessage(nin, true);
    if (ninErr) {
      toast.error(ninErr);
      return;
    }

    if (isEtranzactProvider) {
      const bvnErr = getNinValidationMessage(bvn, true);
      if (bvnErr) {
        toast.error(`BVN: ${bvnErr}`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: CreateFarmerWalletPayload & { bvn?: string } = {
        walletProviderCode: provider.code,
        isDefault,
        phoneNumber: phone.trim(),
        fullName: fullName.trim(),
        nin: normalizeNinBvnInput(nin),
        ...(isEtranzactProvider && { bvn: normalizeNinBvnInput(bvn) }),
        dob: dob.trim(),
        transactionPin: transactionPin.trim(),
      };
      const response = await sharedApis.createUserWallet(
        {
          businessCode: businessCode,
          organizationCode,
          userId: user.id,
        },
        payload
      );
      const body = response as unknown as {
        succeeded?: boolean;
        message?: string;
        data?: { accountName?: string; walletAccountNumber?: string };
      };

      if (body?.succeeded) {
        setSuccessDetails(body.data ?? null);
        const walletId = await fetchCreatedWalletId(provider);
        setCreatedWalletId(walletId);
        setIsSuccessModalOpen(true);
        closeDrawerOnly();
      } else {
        toast.error(body?.message ?? 'Failed to create wallet. Please try again.');
      }
    } catch (error) {
      console.error('Create wallet error:', error);
      toast.error(formatCreateWalletError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const goToWallet = () => {
    const role = activeRole ?? 'Farmer';
    const basePath = `/${role.toLocaleLowerCase()}/wallet`;
    const path = createdWalletId ? `${basePath}/${createdWalletId}` : basePath;
    reset();
    onSuccess();
    void navigate(path);
  };

  const displayAccountName = ((): string => {
    const fromApi = successDetails?.accountName?.trim();
    if (fromApi && fromApi.length > 0) return fromApi;
    const fromForm = fullName.trim();
    return fromForm.length > 0 ? fromForm : '—';
  })();
  const displayWalletNumber = ((): string => {
    const fromApi = successDetails?.walletAccountNumber?.trim();
    if (fromApi && fromApi.length > 0) return fromApi;
    const fromForm = phone.trim();
    return fromForm.length > 0 ? fromForm : '—';
  })();

  return (
    <>
      <Modal isOpen={isOpen} onClose={handleClose}>
        <div className={`p-4 ${step == 2 ? " max-h-[calc(100vh-64px)] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#E4E4E6_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#E4E4E6] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#686868]" : ''}`}>
          {step === 1 && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                  <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <WalletStackIcon color="#008F62" className='w-6 h-6' />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Create Wallet</h2>
                <p className="text-[#686868] text-[13px] mt-1 mb-4">Choose a wallet provider to get started.</p>
              </div>
              <div className='bg-[#FCFCFC] -mx-4 p-4'>
                <label id="provider-label" className="block text-[#686868] text-[13px] font-medium mb-2">Wallet Provider</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProviderDropdownOpen((open) => !open)}
                    className="w-full flex items-center justify-between px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-left text-[13px] text-[#1e1e1e] bg-white"
                    aria-haspopup="listbox"
                    aria-expanded={providerDropdownOpen}
                    aria-labelledby="provider-label"
                  >
                    <span className={provider ? 'text-[#1E1E1E]' : 'text-[#B9B9B9]'}>{provider ? provider.name : 'Select Wallet Provider'}</span>
                    <ChevronDown className="w-4 h-4 text-[#686868]" />
                  </button>
                  {providerDropdownOpen && (
                    <ul
                      className="absolute z-10 mt-1 w-full border border-[#e4e4e6] rounded-[12px] bg-white shadow-lg max-h-48 overflow-auto"
                      role="listbox"
                    >
                      {(walletProviders ?? []).map((opt: WalletProvider) => (
                        <li
                          key={opt.providerId}
                          role="option"
                          aria-selected={provider?.code === opt.code}
                          onClick={() => {
                            setProvider(opt);
                            setProviderDropdownOpen(false);
                          }}
                          className="px-4 py-3 text-[13px] text-[#1e1e1e] hover:bg-[#f1f1f3] cursor-pointer"
                        >
                          {opt.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep2ValidationForced(true);
                    setStep(2);
                  }}
                  disabled={!canContinueStep1}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="bg-white border-[1.3px] rounded-2xl overflow-hidden drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                  {
                    getWalletProviderIconSrc(provider?.name ?? '') ?
                      <img
                        src={getWalletProviderIconSrc(provider?.name ?? '') ?? ''}
                        alt={provider?.name || ''}
                        className="w-16 h-16 object-contain"
                      />
                      :
                      <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                        <Wallet02Icon color="#008F62" className='w-6 h-6' />
                      </div>
                  }
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">
                  Create {provider?.name ?? 'Wallet'} Wallet
                </h2>
                <p className="text-[#686868] text-[13px] mt-1 mb-4">
                  Enter your details exactly as registered with {provider?.name ?? 'the provider'}.
                </p>
              </div>
              <div className="space-y-4 bg-[#FCFCFC] -mx-4 p-4">
                {/* Phone Number Input */}
                <ValidatedInput
                  label="Registered Phone Number"
                  type="tel"
                  value={phone}
                  onChange={(val) => handlePhoneChange(sanitizePhoneNumber(val))}
                  placeholder="e.g. 08012345678 or +2348012345678"
                  validate={(val) => getPhoneNumberValidationMessage(val, { format: 'nigerian' })}
                  forceTouched={step2ValidationForced && autofilledFieldsRef.current.has('phone')}
                  helperText={
                    phoneVerified ? undefined : "We'll send a code to this number when you continue."
                  }
                  labelRight={
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-medium ${
                        phoneVerified ? 'text-[#059669]' : 'text-[#989898]'
                      }`}
                    >
                      {phoneVerified ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </>
                      ) : (
                        'Not verified'
                      )}
                    </span>
                  }
                />

                {/* Full Name Input */}
                <ValidatedInput
                  label="Full Name"
                  value={fullName}
                  onChange={setFullName}
                  placeholder="As on ID"
                  validate={validateFullName}
                  forceTouched={step2ValidationForced && autofilledFieldsRef.current.has('fullName')}
                  ariaLabel="Full name"
                />

                {/* NIN Input */}
                <ValidatedInput
                  label="National Identification Number (NIN)"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={nin}
                  onChange={(val) => setNin(sanitizeNinBvnDigits(val))}
                  placeholder="11-digit NIN"
                  validate={(val) => getNinValidationMessage(val, true)}
                  forceTouched={step2ValidationForced && autofilledFieldsRef.current.has('nin')}
                  ariaLabel="NIN"
                  afterInput={<VerificationStatusLine status={ninVerification} />}
                />

                {/* BVN Input (Conditional) */}
                {isEtranzactProvider && (
                  <ValidatedInput
                    label="Bank Verification Number (BVN)"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={bvn}
                    onChange={(val) => setBvn(sanitizeNinBvnDigits(val))}
                    placeholder="11-digit BVN"
                    validate={(val) => getBvnValidationMessage(val, true)}
                    forceTouched={step2ValidationForced && autofilledFieldsRef.current.has('bvn')}
                    ariaLabel="BVN"
                    afterInput={<VerificationStatusLine status={bvnVerification} />}
                  />
                )}

                {/* Date of Birth Input */}
                <div>
                  <label htmlFor="dob" className="block text-[#686868] text-[13px] font-medium mb-2">
                    Date of Birth
                  </label>
                  <input
                    id="dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={`dob-input w-full px-4 py-3 border border-[#e4e4e6] rounded-[12px] text-[13px] outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669] ${
                      dob ? "text-[#1e1e1e]" : "text-[#a1a1aa]"
                    }`}
                    aria-label="Date of birth"
                  />
                </div>

                {/* Transaction PIN Inputs */}
                <div>
                  <label htmlFor="transaction-pin" className="block text-[#686868] text-[13px] font-medium mb-2">
                    Transaction PIN
                  </label>
                  <PinBoxes value={transactionPin} onChange={setTransactionPin} ariaLabel="Transaction PIN" />
                  <p className="text-[#989898] text-[12px] mt-1">Use 4 digits for wallet transactions.</p>
                </div>

                <div>
                  <label htmlFor="confirm-pin" className="block text-[#686868] text-[13px] font-medium mb-2">
                    Confirm Transaction PIN
                  </label>
                  <PinBoxes value={confirmPin} onChange={setConfirmPin} ariaLabel="Confirm transaction PIN" />
                  {confirmPin.length === PIN_LENGTH && !pinsMatch && (
                    <p className="text-red-500 text-[12px] mt-1">PINs do not match.</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => void handleContinueStep2()}
                  disabled={!canContinueStep2 || sendingOtp}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingOtp ? 'Sending code…' : 'Continue'}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col items-center py-6 gap-1">
                <div className="p-1 bg-[#22FFB90D] rounded-2xl mb-2">
                  <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
                    <WalletStackIcon color="#008F62" className='w-6 h-6' />
                  </div>
                </div>
                <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Confirm Wallet Details</h2>
              </div>
              <div className="text-[#686868] text-[13px] mt-1 -mb-4 bg-[#FCFCFC]">
                <div className="mt-4 p-4 border border-[#e4e4e6] rounded-[12px] bg-[#fafafa] space-y-3">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868] text-sm">Summary</span>
                    <span className="text-[#1e1e1e] font-medium">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="mt-2 flex items-center gap-1 text-[#059669] text-[13px] font-medium"
                      >
                        <PencilEdit02Icon className="w-4 h-4" />
                      </button>
                    </span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Provider</span>
                    <span className="text-[#1e1e1e] font-medium">{provider?.name}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Phone Number</span>
                    <span className="text-[#1e1e1e] font-medium">{phone}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Name</span>
                    <span className="text-[#1e1e1e] font-medium">{fullName}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">NIN</span>
                    <span className="text-[#1e1e1e] font-medium">{maskNinOrBvn(nin)}</span>
                  </div>
                  {isEtranzactProvider && (
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">BVN</span>
                      <span className="text-[#1e1e1e] font-medium">{maskNinOrBvn(bvn)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Date of birth</span>
                    <span className="text-[#1e1e1e] font-medium">{dob}</span>
                  </div>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#686868]">Transaction PIN</span>
                    <span className="text-[#1e1e1e] font-medium">••••</span>
                  </div>
                </div>
              </div>
              <p className="text-[#686868] bg-[#EFEFF3] p-2 rounded-lg text-[12px] mt-8 text-center">
                Verify all details are accurate to avoid delays in wallet activation.
              </p>
              <div className="flex gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => void handleCreate()}
                  disabled={submitting}
                  className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium disabled:opacity-50"
                >
                  {submitting ? 'Creating…' : 'Create Wallet'}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal width="480px" isOpen={otpModalOpen} onClose={() => setOtpModalOpen(false)}>
        <div className="flex flex-col items-center gap-6 px-4 py-10 text-center">
          <div className="p-1 bg-[#22FFB90D] rounded-2xl">
            <div className="p-3 bg-white border-[1.3px] border-[#008F62] rounded-2xl drop-shadow-[0px_1px_4px_2px_rgba(0,0,0,0.02)]">
              <Smartphone color="#008F62" className="w-6 h-6" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="text-[#1e1e1e] text-[18px] font-semibold">Verify Phone Number</h2>
            <p className="text-[#686868] text-[13px]">Enter the verification code we sent to your phone number</p>
          </div>
          <OtpBoxes value={otpValue} onChange={setOtpValue} ariaLabel="Phone verification code" />
          <div className="flex w-full gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleResendOtp()}
              disabled={resendingOtp}
              className="flex-1 px-4 py-3 border border-[#e4e4e6] rounded-full text-[#1e1e1e] text-[14px] font-medium disabled:opacity-50"
            >
              {resendingOtp ? 'Resending…' : 'Resend Code'}
            </button>
            <button
              type="button"
              onClick={() => void handleVerifyOtp()}
              disabled={otpValue.trim().length !== OTP_LENGTH || verifyingOtp}
              className="flex-1 px-4 py-3 bg-[#059669] text-white rounded-full text-[14px] font-medium disabled:opacity-50"
            >
              {verifyingOtp ? 'Verifying…' : 'Verify'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        width="539px"
        isOpen={isSuccessModalOpen}
        onClose={reset}
      >
        <div
          className="flex flex-col overflow-hidden rounded-[16px] xborder border-[#d5d5d9] bg-white mt-6"
          role="status"
          aria-live="polite"
        >
          <div className="relative border-b border-[#efeff3] bg-white px-4 pb-8 pt-10">
            <div className="flex flex-col items-center gap-6 text-center">
              <div
                className="flex size-[55px] shrink-0 items-center justify-center rounded-[16px] border-[1.3px] border-[#008f62] bg-white shadow-[0px_0px_4px_0px_rgba(0,0,0,0.1),0px_0px_0px_7.532px_rgba(34,255,185,0.05)]"
                aria-hidden
              >
                <CheckCircle2 className="size-6 text-[#008f62]" strokeWidth={2} />
              </div>
              <div className="flex w-full flex-col gap-2">
                <h2 className="text-[16px] font-semibold leading-[1.2] text-[#1e1e1e]">
                  Created Successfully
                </h2>
                <p className="text-[13px] font-normal leading-[1.2] text-[#686868]">
                  Your {provider?.name ?? 'wallet'} wallet is now active and ready to use.
                </p>
              </div>
            </div>
          </div>

          {/* Account details — Figma S200 card on #fcfcfc */}
          <div className="bg-[#fcfcfc] p-4">
            <div className="rounded-[16px] border border-[#efeff3] bg-white p-4">
              <div className="flex flex-col gap-4 text-[13px] leading-[1.2]">
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="shrink-0 text-[#686868]">Account Name</span>
                  <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                    {displayAccountName}
                  </span>
                </div>
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="shrink-0 text-[#686868]">Wallet Account Number</span>
                  <span className="min-w-0 text-right font-normal text-[#1e1e1e]">
                    {displayWalletNumber}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer — Cancel + primary */}
          <div className="flex gap-2 border-t border-[#efeff3] bg-white p-4">
            <button
              type="button"
              onClick={reset}
              className="flex h-10 flex-1 items-center justify-center rounded-[16px] border border-[#e8e8e8] bg-white px-4 py-2 text-[14px] font-medium leading-[1.2] text-[#414141] shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={goToWallet}
              className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-white bg-[#059669] px-4 py-2.5 text-[14px] font-medium leading-[1.2] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]"
            >
              Go to Wallet
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default CreateWalletModal;