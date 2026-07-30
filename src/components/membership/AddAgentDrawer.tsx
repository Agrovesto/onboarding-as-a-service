import { ChevronDown, Loader2, Pencil, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Add_Membership_Icon, People_Icon } from '@/assets/images';
import Drawer from '@/components/ui/Drawer';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { createMembershipAgent } from '@/services/membership';
import type { CreateMembershipAgentPayload } from '@/services/membership/type';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';
import { createNinRemoteValidator, getNinBvnValidationMessage, normalizeNinBvnInput, sanitizeNinBvnDigits, NIN_BVN_DIGIT_LENGTH } from '@/utils/ninBvn';
import {
  getPhoneNumberValidationMessage,
  PHONE_NUMBER_DIGIT_LENGTH,
  sanitizePhoneNumber,
} from '@/utils/phoneNumber';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

interface AddAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
}

const AddAgentDrawer = ({ isOpen, onClose, onSuccess, businessCode }: AddAgentDrawerProps) => {
  const bizCode = useSelector(selectBusinessCode) ?? businessCode;
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [location, setLocation] = useState('');
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [isGenderDropdownOpen, setIsGenderDropdownOpen] = useState(false);
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setGender('');
    setDateOfBirth('');
    setPhoneNumber('');
    setBvn('');
    setNin('');
    setLocation('');
    setSelectedState(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setCities([]);
    setWards([]);
    setVerifiedNinValue(null);
    setIsNinValidating(false);
  }, []);

  useEffect(() => {
    if (!isOpen) resetForm();
  }, [isOpen, resetForm]);

  useEffect(() => {
    const fetchStates = async () => {
      if (!bizCode) return;
      try {
        const response = await sharedApis.getStates({ businessCode: bizCode });
        const data = response.data ?? response;
        setStates(Array.isArray(data) ? data : (data as { data?: States[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    if (isOpen) void fetchStates();
  }, [isOpen, bizCode]);

  useEffect(() => {
    if (!selectedState?.stateId) {
      setCities([]);
      setSelectedLga(null);
      setSelectedWard(null);
      setWards([]);
      return;
    }
    const fetchCities = async () => {
      if (!bizCode) return;
      try {
        const response = await sharedApis.getCities({
          stateId: Number(selectedState.stateId),
          businessCode: bizCode,
        });
        const data = response.data ?? response;
        setCities(Array.isArray(data) ? data : (data as { data?: Cities[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching cities:', error);
      }
    };
    void fetchCities();
  }, [selectedState, bizCode]);

  useEffect(() => {
    if (!selectedLga?.lgaId) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const fetchWards = async () => {
      if (!bizCode) return;
      try {
        const response = await sharedApis.getWards({
          lgaId: Number(selectedLga.lgaId),
          businessCode: bizCode,
        });
        const data = response.data ?? response;
        setWards(Array.isArray(data) ? data : (data as { data?: Wards[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    void fetchWards();
  }, [selectedLga, bizCode]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );
  const filteredWards = wards.filter((w) =>
    w.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
  );

  const validateStep1 = (): boolean => {
    if (!firstName.trim()) {
      toast.error('First name is required');
      return false;
    }
    if (!lastName.trim()) {
      toast.error('Last name is required');
      return false;
    }
    const phoneError = getPhoneNumberValidationMessage(phoneNumber, 'required');
    if (phoneError) {
      toast.error(phoneError);
      return false;
    }
    if (!gender) {
      toast.error('Please select gender');
      return false;
    }
    if (!dateOfBirth) {
      toast.error('Date of birth is required');
      return false;
    }
    const ninBvnError = getNinBvnValidationMessage(nin, bvn, 'optional');
    if (ninBvnError) {
      toast.error(ninBvnError);
      return false;
    }
    if (!selectedState?.state) {
      toast.error('Please select state');
      return false;
    }
    if (!selectedLga?.name) {
      toast.error('Please select LGA');
      return false;
    }
    if (!selectedWard?.name) {
      toast.error('Please select ward');
      return false;
    }
    if (!location.trim()) {
      toast.error('Community / Location is required');
      return false;
    }
    return true;
  };

  /**
   * Remotely verifies NIN when provided and not already verified for the current value.
   * Skips verification when NIN is empty (optional field).
   *
   * @returns True when NIN is empty, already verified, or remote validation succeeds
   */
  const ensureNinVerified = async (): Promise<boolean> => {
    const normalizedNin = normalizeNinBvnInput(nin);
    if (!normalizedNin) {
      return true;
    }
    if (verifiedNinValue === normalizedNin) {
      return true;
    }
    setIsNinValidating(true);
    try {
      const validateNin = createNinRemoteValidator((p) =>
        sharedApis.verifyNin({ ...p, businessCode: bizCode }),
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

  const handleContinue = (): void => {
    if (!validateStep1()) return;
    void (async () => {
      const ninOk = await ensureNinVerified();
      if (!ninOk) return;
      setStep(2);
    })();
  };

  const handleSubmit = async () => {
    if (!bizCode) {
      toast.error('Business code is required');
      return;
    }
    if (!validateStep1()) return;
    const ninOk = await ensureNinVerified();
    if (!ninOk) return;
    const phoneError = getPhoneNumberValidationMessage(phoneNumber, 'required');
    if (phoneError) {
      toast.error(phoneError);
      return;
    }
    const payload: CreateMembershipAgentPayload = {
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber.trim(),
      gender,
      dateOfBirth,
      location: location.trim(),
      state: selectedState?.state ?? '',
      lga: selectedLga?.name ?? '',
      ward: selectedWard?.name ?? '',
      bvn: normalizeNinBvnInput(bvn),
      nin: normalizeNinBvnInput(nin),
    };
    setIsLoading(true);
    try {
      await createMembershipAgent(
        { businessCode: bizCode, userType: UserType.AGENT },
        payload
      );
      toast.success('Agent created successfully');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message = error && typeof error === 'object' && 'response' in error && (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error((message as string) || 'Failed to create agent');
    } finally {
      setIsLoading(false);
    }
  };

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
  const formatDob = dateOfBirth ? new Date(dateOfBirth).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-full px-6 pb-8">
        <div className="flex flex-col items-center gap-2 mb-6">
          <img src={Add_Membership_Icon} alt="Agent" />
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Add Agent</h2>
          <p className="text-[14px] text-[#686868] text-center">
            Enter the agent&apos;s details to register them on the platform.
          </p>
        </div>

        <div className="mb-4 flex items-center justify-center">
          <span className="text-[13px] text-[#686868]">Step {step} of 2</span>
        </div>

        {step === 1 && (
          <>
            <h3 className="text-[16px] font-medium text-[#1e1e1e] mb-1">Agent identity details</h3>
            <p className="text-[13px] text-[#686868] mb-4">
              Provide the agent&apos;s personal and identification information. This is required for verification and eligibility.
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] text-[#686868] mb-1">First name</label>
                  <input
                    type="text"
                    placeholder="Enter first name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-[13px] text-[#686868] mb-1">Last name</label>
                  <input
                    type="text"
                    placeholder="Enter last name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Middle name</label>
                <input
                  type="text"
                  placeholder="Enter middle name"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                />
              </div>

              <div className="relative">
                <label className="block text-[13px] text-[#686868] mb-1">Gender</label>
                <button
                  type="button"
                  onClick={() => setIsGenderDropdownOpen(!isGenderDropdownOpen)}
                  className="w-full flex items-center justify-between border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-left text-[14px]"
                >
                  <span className={gender ? 'text-[#1e1e1e]' : 'text-[#989898]'}>{gender || 'Select'}</span>
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </button>
                {isGenderDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg overflow-hidden">
                    {GENDER_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => { setGender(opt); setIsGenderDropdownOpen(false); }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Date of birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Phone number</label>
                <input
                  type="tel"
                  placeholder="08012345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
                  maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] text-[#686868] mb-1">BVN</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter 11-digit BVN"
                    value={bvn}
                    onChange={(e) => setBvn(sanitizeNinBvnDigits(e.target.value))}
                    maxLength={NIN_BVN_DIGIT_LENGTH}
                    className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-[13px] text-[#686868] mb-1">NIN</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter 11-digit NIN"
                    value={nin}
                    onChange={(e) => {
                      setNin(sanitizeNinBvnDigits(e.target.value));
                      setVerifiedNinValue(null);
                    }}
                    onBlur={() => {
                      void (async () => {
                        const normalizedNin = normalizeNinBvnInput(nin);
                        if (normalizedNin?.length !== NIN_BVN_DIGIT_LENGTH) return;
                        if (normalizedNin === verifiedNinValue) return;
                        await ensureNinVerified();
                      })();
                    }}
                    maxLength={NIN_BVN_DIGIT_LENGTH}
                    className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                  />
                  {isNinValidating && <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>}
                  {!isNinValidating && verifiedNinValue && verifiedNinValue === normalizeNinBvnInput(nin) ? (
                    <p className="mt-1 text-[12px] text-[#059669]">NIN verified</p>
                  ) : null}
                </div>
              </div>

              <div className="relative">
                <label className="block text-[13px] text-[#686868] mb-1">State</label>
                <div
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 flex items-center gap-2 cursor-pointer"
                  onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
                >
                  <Search className="w-4 h-4 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search states..."
                    value={stateSearchTerm || (selectedState?.state ?? '')}
                    onChange={(e) => { setStateSearchTerm(e.target.value); setSelectedState(null); }}
                    onFocus={() => setIsStateDropdownOpen(true)}
                    className="flex-1 bg-transparent outline-none text-[14px]"
                  />
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </div>
                {isStateDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                    {filteredStates.map((s) => (
                      <button
                        key={s.stateId}
                        type="button"
                        onClick={() => { setSelectedState(s); setStateSearchTerm(''); setIsStateDropdownOpen(false); }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                      >
                        {s.state}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="block text-[13px] text-[#686868] mb-1">LGA</label>
                <div
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 flex items-center gap-2 cursor-pointer"
                  onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
                >
                  <Search className="w-4 h-4 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search LGA..."
                    value={lgaSearchTerm || (selectedLga?.name ?? '')}
                    onChange={(e) => { setLgaSearchTerm(e.target.value); setSelectedLga(null); }}
                    onFocus={() => setIsLgaDropdownOpen(true)}
                    className="flex-1 bg-transparent outline-none text-[14px]"
                  />
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </div>
                {isLgaDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                    {filteredLgas.map((c) => (
                      <button
                        key={c.lgaId}
                        type="button"
                        onClick={() => { setSelectedLga(c); setLgaSearchTerm(''); setIsLgaDropdownOpen(false); }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="block text-[13px] text-[#686868] mb-1">Ward</label>
                <div
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 flex items-center gap-2 cursor-pointer"
                  onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
                >
                  <Search className="w-4 h-4 text-[#686868]" />
                  <input
                    type="text"
                    placeholder="Search ward..."
                    value={wardSearchTerm || (selectedWard?.name ?? '')}
                    onChange={(e) => { setWardSearchTerm(e.target.value); setSelectedWard(null); }}
                    onFocus={() => setIsWardDropdownOpen(true)}
                    className="flex-1 bg-transparent outline-none text-[14px]"
                  />
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </div>
                {isWardDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#E4E4E6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                    {filteredWards.map((w) => (
                      <button
                        key={w.wardId}
                        type="button"
                        onClick={() => { setSelectedWard(w); setWardSearchTerm(''); setIsWardDropdownOpen(false); }}
                        className="block w-full text-left px-4 py-2 hover:bg-[#f7f7f7] text-[14px]"
                      >
                        {w.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[13px] text-[#686868] mb-1">Community / Location</label>
                <input
                  type="text"
                  placeholder="Enter location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full border border-[#E4E4E6] rounded-[12px] px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border border-[#E4E4E6] rounded-[16px] text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinue}
                disabled={isNinValidating}
                className="flex-1 py-2.5 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isNinValidating ? 'Validating NIN...' : 'Continue'}
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h3 className="text-[16px] font-medium text-[#1e1e1e] mb-4">Review agent details</h3>

            <div className="space-y-4">
              <div className="border border-[#e4e4e6] rounded-[12px] p-4">
                <h4 className="text-[14px] font-medium text-[#686868] mb-2">Contact Information</h4>
                <p className="text-[13px] text-[#1e1e1e]">Phone number: {phoneNumber || 'N/A'}</p>
              </div>
              <div className="border border-[#e4e4e6] rounded-[12px] p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[14px] font-medium text-[#686868]">Personal & Identity</h4>
                  <button type="button" onClick={() => setStep(1)} className="text-[#059669] hover:opacity-80">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[13px] text-[#1e1e1e]">Full name: {fullName || 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">Phone number: {phoneNumber || 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">Gender: {gender || 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">Date of birth: {formatDob || 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">BVN: {bvn || 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">NIN: {nin || 'N/A'}</p>
              </div>
              <div className="border border-[#e4e4e6] rounded-[12px] p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[14px] font-medium text-[#686868]">Location</h4>
                  <button type="button" onClick={() => setStep(1)} className="text-[#059669] hover:opacity-80">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[13px] text-[#1e1e1e]">State: {selectedState?.state ?? 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">LGA: {selectedLga?.name ?? 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">Ward: {selectedWard?.name ?? 'N/A'}</p>
                <p className="text-[13px] text-[#1e1e1e]">Community: {location || 'N/A'}</p>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border border-[#E4E4E6] rounded-[16px] text-[14px] font-medium text-[#686868] hover:bg-[#f9f9f9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isLoading}
                className="flex-1 flex justify-center items-center text-center py-2.5 bg-[#059669] text-white rounded-[16px] text-[14px] font-medium hover:bg-[#047857] disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add agent'}
              </button>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};

export default AddAgentDrawer;
