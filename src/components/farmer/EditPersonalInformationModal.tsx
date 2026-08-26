import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, X } from 'lucide-react';
import { useState, useEffect, useRef, Fragment } from 'react';
import toast from 'react-hot-toast';

import { Link_Farmer_To_Coop_Icon } from '@/assets/images';
import { validateEmail } from '@/helperFunction/utils';
import { sharedApis } from '@/services/shared';
import {
  createNinRemoteValidator,
  getNinBvnValidationMessage,
  normalizeNinBvnInput,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';
import {
  PHONE_NUMBER_INVALID_MESSAGE,
  validatePhoneNumber,
} from '@/utils/phoneNumber';

interface EditPersonalInformationModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  currentInfo: {
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string | null;
    bvn: string | null;
    nin: string | null;
  };
  onSave: (info: {
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string | null;
    bvn: string | null;
    nin: string | null;
  }) => void;
  isSaving?: boolean;
}

const EditPersonalInformationModal = ({
  isOpen,
  onClose,
  businessCode,
  currentInfo,
  onSave,
  isSaving = false,
}: EditPersonalInformationModalProps) => {
  const [name, setName] = useState(currentInfo.name || '');
  const [gender, setGender] = useState(currentInfo.gender || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    currentInfo.dateOfBirth || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(currentInfo.phoneNumber || '');
  const [email, setEmail] = useState(currentInfo.email || '');
  const [bvn, setBvn] = useState(currentInfo.bvn || '');
  const [nin, setNin] = useState(currentInfo.nin || '');

  const [isGenderDropdownOpen, setIsGenderDropdownOpen] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState(false);

  const genderDropdownRef = useRef<HTMLDivElement>(null);

  const genderOptions = ['Male', 'Female', 'Other'];

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setName(currentInfo.name || '');
      setGender(currentInfo.gender || '');
      setDateOfBirth(
        currentInfo.dateOfBirth || ''
      );
      setPhoneNumber(currentInfo.phoneNumber || '');
      setEmail(currentInfo.email || '');
      setBvn(sanitizeNinBvnDigits(currentInfo.bvn || ''));
      setNin(sanitizeNinBvnDigits(currentInfo.nin || ''));
      setPhoneError('');
      setEmailError('');
      setPhoneTouched(false);
      setEmailTouched(false);
      setVerifiedNinValue(null);
    }
  }, [isOpen, currentInfo]);

  const validateNinRemotely = async (): Promise<boolean> => {
    const normalizedNin = normalizeNinBvnInput(nin);
    if (!normalizedNin) return true;
    if (verifiedNinValue === normalizedNin) return true;
    setIsNinValidating(true);
    try {
      const validateNin = createNinRemoteValidator((p) =>
        sharedApis.verifyNin({ ...p, businessCode }),
      );
      const result = await validateNin(nin);
      if (!result.isValid) {
        toast.error(result.message || 'NIN is invalid');
        setVerifiedNinValue(null);
        return false;
      }
      setVerifiedNinValue(normalizedNin);
      return true;
    } catch (_error) {
      toast.error('Unable to validate NIN at this time. Please try again.');
      setVerifiedNinValue(null);
      return false;
    } finally {
      setIsNinValidating(false);
    }
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (genderDropdownRef.current && !genderDropdownRef.current.contains(event.target as Node)) {
        setIsGenderDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePhoneBlur = () => {
    setPhoneTouched(true);
    if (phoneNumber.trim() && !validatePhoneNumber(phoneNumber)) {
      setPhoneError(PHONE_NUMBER_INVALID_MESSAGE);
    } else {
      setPhoneError('');
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    if (email.trim() && !validateEmail(email)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(value);
    if (phoneTouched) {
      if (value.trim() && !validatePhoneNumber(value)) {
        setPhoneError(PHONE_NUMBER_INVALID_MESSAGE);
      } else {
        setPhoneError('');
      }
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (emailTouched) {
      if (value.trim() && !validateEmail(value)) {
        setEmailError('Please enter a valid email address');
      } else {
        setEmailError('');
      }
    }
  };

  const handleSave = async () => {
    // Validate required fields
    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!gender) {
      toast.error('Please select a gender');
      return;
    }

    if (!dateOfBirth) {
      toast.error('Date of birth is required');
      return;
    }

    if (!phoneNumber.trim()) {
      toast.error('Phone number is required');
      return;
    }

    if (phoneNumber.trim() && !validatePhoneNumber(phoneNumber)) {
      setPhoneTouched(true);
      setPhoneError(PHONE_NUMBER_INVALID_MESSAGE);
      toast.error(PHONE_NUMBER_INVALID_MESSAGE);
      return;
    }

    if (email.trim() && !validateEmail(email)) {
      setEmailTouched(true);
      setEmailError('Please enter a valid email address');
      toast.error('Please enter a valid email address');
      return;
    }

    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return;
    }
    // if (!(await validateNinRemotely())) return;

    const nBvn = normalizeNinBvnInput(bvn);
    const nNin = normalizeNinBvnInput(nin);
    onSave({
      name: name.trim(),
      gender,
      dateOfBirth,
      phoneNumber: phoneNumber.trim(),
      email: email.trim() || null,
      bvn: nBvn || null,
      nin: nNin || null,
    });
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-[539px] max-h-[80vh] overflow-y-auto transform rounded-[16px] bg-white text-left align-middle shadow-xl transition-all flex flex-col">
              <div className="px-[16px] py-[24px]">
                {/* Header */}
                 {/* Close Button */}
                 <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-[#686868] hover:text-[#1e1e1e] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Icon */}
                  <div className="flex justify-center my-[24px]">
                    <img src={Link_Farmer_To_Coop_Icon} alt="link farmer to membership" className="w-16 h-16" />
                  </div>

                  {/* Title */}
                  <Dialog.Title
                    as="h3"
                    className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2"
                  >
                    Edit Farmer Personal Information
                  </Dialog.Title>

                  {/* Description */}
                  <p className="text-[#686868] text-[16px] text-center mb-6">
                    Update the farmer&apos;s personal details
                  </p>
                </div>

                {/* Form Fields */}
                <div className="pb-6 bg-[#fcfcfc] p-[16px] border-t border-[#e4e4e6] flex flex-col gap-4">
                  {/* Name */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:border-[#059669]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Gender */}

                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <div className="relative" ref={genderDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setIsGenderDropdownOpen(!isGenderDropdownOpen)}
                        className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:border-[#059669]"
                      >
                        <span className={gender ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {gender || 'Select'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#686868] transition-transform ${
                            isGenderDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isGenderDropdownOpen && (
                        <div className="absolute z-10 w-full mt-2 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-hidden">
                          <div className="max-h-48 overflow-y-auto">
                            {genderOptions.map((option) => (
                              <button
                                key={option}
                                type="button"
                                onClick={() => {
                                  setGender(option);
                                  setIsGenderDropdownOpen(false);
                                }}
                                className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[13px] text-[#1e1e1e]"
                              >
                                {option}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                      className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:border-[#059669]"
                    />
                  </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Phone Number */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onBlur={handlePhoneBlur}
                      placeholder="Enter phone number"
                      maxLength={11}
                      className={`w-full bg-white border rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none ${
                        phoneError
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-[#e4e4e6] focus:border-[#059669]'
                      }`}
                    />
                    {phoneError && (
                      <p className="text-red-500 text-[12px] mt-1">{phoneError}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      onBlur={handleEmailBlur}
                      placeholder="Enter email address"
                      className={`w-full bg-white border rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none ${
                        emailError
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-[#e4e4e6] focus:border-[#059669]'
                      }`}
                    />
                    {emailError && (
                      <p className="text-red-500 text-[12px] mt-1">{emailError}</p>
                    )}
                  </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* BVN */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      BVN
                    </label>
                    <input
                      type="text"
                      value={bvn}
                      onChange={(e) => setBvn(sanitizeNinBvnDigits(e.target.value))}
                      placeholder="Enter BVN"
                      maxLength={11}
                      className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:border-[#059669]"
                    />
                  </div>

                  {/* NIN */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      NIN
                    </label>
                    <input
                      type="text"
                      value={nin}
                    onChange={(e) => {
                      setNin(sanitizeNinBvnDigits(e.target.value));
                      setVerifiedNinValue(null);
                    }}
                    onBlur={() => {
                      // void validateNinRemotely();
                    }}
                      placeholder="Enter NIN"
                      maxLength={11}
                      className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:border-[#059669]"
                    />
                    {isNinValidating && <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>}
                  </div>
                </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex gap-3 p-[16px] border-t border-[#EFEFF3]">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                  onClick={() => void handleSave()}
                    disabled={isSaving}
                    className="flex-1  px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]  hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : 'Save changes'}
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default EditPersonalInformationModal;
