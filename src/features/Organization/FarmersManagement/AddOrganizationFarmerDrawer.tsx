/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { ChevronDown, Loader2, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Farmer_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import { sanitizePhoneNumber, validateEmail } from '@/helperFunction/utils';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { createOrganizationFarmer } from '@/services/organization';
import type { CreateOrganizationFarmerPayload } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { education, valueChainData } from '@/services/shared/type';
import { UserType } from '@/utils/functions/Enums';
import {
  createNinRemoteValidator,
  getNinBvnValidationMessage,
  normalizeNinBvnInput,
  NIN_BVN_DIGIT_LENGTH,
  sanitizeNinBvnDigits,
} from '@/utils/ninBvn';
import {
  PHONE_NUMBER_INVALID_MESSAGE,
  validatePhoneNumber,
} from '@/utils/phoneNumber';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;

const FARMER_CATEGORIES = valueChainData.map((v) => v.FarmerCategory);

const buildValueChainDto = (
  chainType: string,
  itemNames: string[],
): CreateOrganizationFarmerPayload['valueChainDto'] => {
  const items = itemNames.length > 0 ? itemNames : [''];
  return [
    { valueChainType: chainType || 'Crop', items },
    { valueChainType: '', items: [] },
    { valueChainType: '', items: [] },
  ] as CreateOrganizationFarmerPayload['valueChainDto'];
};

interface AddOrganizationFarmerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  businessCode: string;
  submitFarmer?: (
    payload: CreateOrganizationFarmerPayload,
  ) => Promise<{ succeeded?: boolean; message?: string | null }>;
}

const AddOrganizationFarmerDrawer = ({
  isOpen,
  onClose,
  onSuccess,
  businessCode,
  submitFarmer,
}: AddOrganizationFarmerDrawerProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [location, setLocation] = useState('');
  const [farmerCategory, setFarmerCategory] = useState('');
  const [highestLevelOfEducation, setHighestLevelOfEducation] = useState('');
  const [yearsInAgric, setYearsInAgric] = useState('');
  const [valueChainTypeName, setValueChainTypeName] = useState('Crop');
  const [selectedChainItems, setSelectedChainItems] = useState<string[]>([]);

  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);

  const [isGenderOpen, setIsGenderOpen] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isLgaOpen, setIsLgaOpen] = useState(false);
  const [isWardOpen, setIsWardOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isEducationOpen, setIsEducationOpen] = useState(false);
  const [isVcTypeOpen, setIsVcTypeOpen] = useState(false);
  const [verifiedNinValue, setVerifiedNinValue] = useState<string | null>(null);
  const [isNinValidating, setIsNinValidating] = useState(false);

  const productionEntry = valueChainData.find((v) => v.FarmerCategory === 'Production');
  const chainTypeOptions =
    productionEntry?.ValueChainType.map((t) => t.name) ?? [];

  const chainItemsForType = useMemo(() => {
    const t = productionEntry?.ValueChainType.find((x) => x.name === valueChainTypeName);
    return t?.FarmerValueChainItem.map((i) => i.name) ?? [];
  }, [productionEntry, valueChainTypeName]);

  const isProductionCategory = farmerCategory === 'Production';

  const resetForm = useCallback(() => {
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setGender('');
    setDateOfBirth('');
    setEmail('');
    setPhoneNumber('');
    setBvn('');
    setNin('');
    setLocation('');
    setFarmerCategory('');
    setHighestLevelOfEducation('');
    setYearsInAgric('');
    setValueChainTypeName('Crop');
    setSelectedChainItems([]);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setSelectedState(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setCities([]);
    setWards([]);
    setIsGenderOpen(false);
    setIsStateOpen(false);
    setIsLgaOpen(false);
    setIsWardOpen(false);
    setIsCategoryOpen(false);
    setIsEducationOpen(false);
    setIsVcTypeOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) resetForm();
  }, [isOpen, resetForm]);

  useEffect(() => {
    if (!isOpen) return;
    const loadStates = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response = await sharedApis.getStates({ businessCode });
        const data = response.data ?? response;
        setStates(Array.isArray(data) ? data : (data as { data?: States[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    void loadStates();
  }, [isOpen, businessCode]);

  useEffect(() => {
    if (!selectedState?.stateId) {
      setCities([]);
      setSelectedLga(null);
      setSelectedWard(null);
      setWards([]);
      return;
    }
    const loadCities = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response = await sharedApis.getCities({
          stateId: Number(selectedState.stateId),
          businessCode,
        });
        const data = response.data ?? response;
        setCities(Array.isArray(data) ? data : (data as { data?: Cities[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching LGAs:', error);
      }
    };
    void loadCities();
  }, [selectedState, businessCode]);

  useEffect(() => {
    if (!selectedLga?.lgaId) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadWards = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response = await sharedApis.getWards({
          lgaId: Number(selectedLga.lgaId),
          businessCode,
        });
        const data = response.data ?? response;
        setWards(Array.isArray(data) ? data : (data as { data?: Wards[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    void loadWards();
  }, [selectedLga, businessCode]);

  useEffect(() => {
    setSelectedChainItems([]);
  }, [valueChainTypeName]);

  useEffect(() => {
    if (chainTypeOptions.length > 0 && !chainTypeOptions.includes(valueChainTypeName)) {
      setValueChainTypeName(chainTypeOptions[0]);
    }
  }, [chainTypeOptions, valueChainTypeName]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase()),
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase()),
  );
  const filteredWards = wards.filter((w) =>
    w.name.toLowerCase().includes(wardSearchTerm.toLowerCase()),
  );

  const toggleChainItem = (name: string): void => {
    setSelectedChainItems((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name],
    );
  };

  const validate = (): boolean => {
    if (!firstName.trim()) {
      toast.error('First name is required');
      return false;
    }
    if (!lastName.trim()) {
      toast.error('Last name is required');
      return false;
    }
    if (!phoneNumber.trim()) {
      toast.error('Phone number is required');
      return false;
    }
    if (!validatePhoneNumber(phoneNumber.trim())) {
      toast.error(PHONE_NUMBER_INVALID_MESSAGE);
      return false;
    }
    if (email.trim() && !validateEmail(email.trim())) {
      toast.error('Enter a valid email address');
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
      toast.error('Community / location is required');
      return false;
    }
    if (!farmerCategory) {
      toast.error('Please select farmer category');
      return false;
    }
    if (!highestLevelOfEducation) {
      toast.error('Please select education level');
      return false;
    }
    const years = Number.parseInt(yearsInAgric, 10);
    if (!Number.isFinite(years) || years < 0) {
      toast.error('Years in agriculture must be a valid non-negative number');
      return false;
    }
    const ninBvnError = getNinBvnValidationMessage(nin, bvn);
    if (ninBvnError) {
      toast.error(ninBvnError);
      return false;
    }
    return true;
  };

  const validateNinRemotely = useCallback(async (): Promise<boolean> => {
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
  }, [nin, verifiedNinValue]);

  const handleSubmit = async (): Promise<void> => {
    if (!validate()) return;
    // if (!(await validateNinRemotely())) return;
    if (!businessCode) {
      toast.error('Business code is missing');
      return;
    }
    const years = Number.parseInt(yearsInAgric, 10);
    const valueChainDto: CreateOrganizationFarmerPayload['valueChainDto'] = isProductionCategory
      ? buildValueChainDto(
        valueChainTypeName || (chainTypeOptions[0] ?? 'Crop'),
        selectedChainItems,
      )
      : ([
        { valueChainType: '', items: [''] },
        { valueChainType: '', items: [] },
        { valueChainType: '', items: [] },
      ] as CreateOrganizationFarmerPayload['valueChainDto']);

    const payload: CreateOrganizationFarmerPayload = {
      bvn: normalizeNinBvnInput(bvn) || '',
      nin: normalizeNinBvnInput(nin) || '',
      phoneNumber: phoneNumber.trim(),
      email: email.trim() || null,
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      gender,
      dateOfBirth,
      location: location.trim(),
      state: selectedState?.state ?? '',
      lga: selectedLga?.name ?? '',
      ward: selectedWard?.name ?? '',
      farmerCategory,
      highestLevelOfEducation,
      yearsInAgric: years,
      valueChainDto,
    };

    setIsSubmitting(true);
    try {
      const response = submitFarmer
        ? await submitFarmer(payload)
        : await createOrganizationFarmer(
          { businessCode, userType: UserType.FARMER },
          payload,
        );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to add farmer');
        return;
      }
      toast.success(response.message || 'Farmer added successfully.');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        error &&
        typeof error === 'object' &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(typeof message === 'string' ? message : 'Failed to add farmer');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col px-6 pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center">
            <Add_Farmer_Icon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Add farmer</h2>
          <p className="text-[14px] text-[#686868]">
            Register a farmer under your organization.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] text-[#686868]">First name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter first name"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] text-[#686868]">Last name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                placeholder="Enter last name"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Middle name</label>
            <input
              type="text"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
              placeholder="Optional"
            />
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">Gender</label>
            <button
              type="button"
              onClick={() => setIsGenderOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
            >
              <span className={gender ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                {gender || 'Select'}
              </span>
              <ChevronDown className="h-4 w-4 text-[#686868]" />
            </button>
            {isGenderOpen && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setGender(opt);
                      setIsGenderOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Date of birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Phone number</label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
              placeholder="08012345678"
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
              placeholder="email@example.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] text-[#686868]">BVN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={NIN_BVN_DIGIT_LENGTH}
                value={bvn}
                onChange={(e) => setBvn(sanitizeNinBvnDigits(e.target.value))}
                className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                placeholder={`Up to ${NIN_BVN_DIGIT_LENGTH} digits`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] text-[#686868]">NIN (optional)</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={NIN_BVN_DIGIT_LENGTH}
                value={nin}
                onChange={(e) => {
                  setNin(sanitizeNinBvnDigits(e.target.value));
                  setVerifiedNinValue(null);
                }}
                className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
                placeholder={`Up to ${NIN_BVN_DIGIT_LENGTH} digits`}
              />
              {isNinValidating && <p className="mt-1 text-[12px] text-[#686868]">Validating NIN...</p>}
            </div>
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">State</label>
            <div
              className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
              onClick={() => setIsStateOpen((o) => !o)}
            >
              <Search className="h-4 w-4 shrink-0 text-[#686868]" />
              <input
                type="text"
                placeholder="Search states..."
                value={stateSearchTerm || (selectedState?.state ?? '')}
                onChange={(e) => {
                  setStateSearchTerm(e.target.value);
                  setSelectedState(null);
                }}
                onFocus={() => setIsStateOpen(true)}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
              />
              <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
            </div>
            {isStateOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {filteredStates.map((s) => (
                  <button
                    key={s.stateId}
                    type="button"
                    onClick={() => {
                      setSelectedState(s);
                      setStateSearchTerm('');
                      setIsStateOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {s.state}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">LGA</label>
            <div
              className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
              onClick={() => setIsLgaOpen((o) => !o)}
            >
              <Search className="h-4 w-4 shrink-0 text-[#686868]" />
              <input
                type="text"
                placeholder="Search LGA..."
                value={lgaSearchTerm || (selectedLga?.name ?? '')}
                onChange={(e) => {
                  setLgaSearchTerm(e.target.value);
                  setSelectedLga(null);
                }}
                onFocus={() => setIsLgaOpen(true)}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
              />
              <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
            </div>
            {isLgaOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {filteredLgas.map((c) => (
                  <button
                    key={c.lgaId}
                    type="button"
                    onClick={() => {
                      setSelectedLga(c);
                      setLgaSearchTerm('');
                      setIsLgaOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">Ward</label>
            <div
              className="flex w-full cursor-pointer items-center gap-2 rounded-[12px] border border-[#E4E4E6] px-3 py-2.5"
              onClick={() => setIsWardOpen((o) => !o)}
            >
              <Search className="h-4 w-4 shrink-0 text-[#686868]" />
              <input
                type="text"
                placeholder="Search ward..."
                value={wardSearchTerm || (selectedWard?.name ?? '')}
                onChange={(e) => {
                  setWardSearchTerm(e.target.value);
                  setSelectedWard(null);
                }}
                onFocus={() => setIsWardOpen(true)}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
              />
              <ChevronDown className="h-4 w-4 shrink-0 text-[#686868]" />
            </div>
            {isWardOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {filteredWards.map((w) => (
                  <button
                    key={w.wardId}
                    type="button"
                    onClick={() => {
                      setSelectedWard(w);
                      setWardSearchTerm('');
                      setIsWardOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Community / location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
              placeholder="Enter community or location"
            />
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">Farmer category</label>
            <button
              type="button"
              onClick={() => setIsCategoryOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
            >
              <span className={farmerCategory ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                {farmerCategory || 'Select'}
              </span>
              <ChevronDown className="h-4 w-4 text-[#686868]" />
            </button>
            {isCategoryOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {FARMER_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setFarmerCategory(c);
                      setIsCategoryOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="mb-1 block text-[13px] text-[#686868]">Highest level of education</label>
            <button
              type="button"
              onClick={() => setIsEducationOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
            >
              <span className={highestLevelOfEducation ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                {highestLevelOfEducation || 'Select'}
              </span>
              <ChevronDown className="h-4 w-4 text-[#686868]" />
            </button>
            {isEducationOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                {education.map((e) => (
                  <button
                    key={e.Level}
                    type="button"
                    onClick={() => {
                      setHighestLevelOfEducation(e.Level);
                      setIsEducationOpen(false);
                    }}
                    className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                  >
                    {e.Level}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]">Years in agriculture</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              value={yearsInAgric}
              onChange={(e) => {
                const rawValue = e.target.value.replace(/\D/g, '');
                if (rawValue === '') {
                  setYearsInAgric('');
                  return;
                }
                const numericValue = Number(rawValue);
                // Cap maximum allowed years at 80
                if (numericValue <= 80) {
                  setYearsInAgric(rawValue);
                }
              }}
              className="w-full rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-[14px] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
              placeholder="e.g. 5"
            />
          </div>

          {isProductionCategory && chainTypeOptions.length > 0 && (
            <div className="relative">
              <label className="mb-1 block text-[13px] text-[#686868]">Value chain type</label>
              <button
                type="button"
                onClick={() => setIsVcTypeOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-[12px] border border-[#E4E4E6] px-3 py-2.5 text-left text-[14px]"
              >
                <span className="text-[#1e1e1e]">{valueChainTypeName}</span>
                <ChevronDown className="h-4 w-4 text-[#686868]" />
              </button>
              {isVcTypeOpen && (
                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-[12px] border border-[#E4E4E6] bg-white shadow-lg">
                  {chainTypeOptions.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setValueChainTypeName(name);
                        setIsVcTypeOpen(false);
                      }}
                      className="block w-full px-4 py-2 text-left text-[14px] hover:bg-[#f7f7f7]"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {isProductionCategory && chainItemsForType.length > 0 && (
            <div>
              <p className="mb-2 text-[13px] text-[#686868]">Value chain items (select one or more)</p>
              <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-[12px] border border-[#E4E4E6] p-3">
                {chainItemsForType.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleChainItem(item)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium ${selectedChainItems.includes(item)
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#f1f1f3] text-[#686868]'
                      }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3 border-t border-[#e4e4e6] pt-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting}
            className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Add farmer
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default AddOrganizationFarmerDrawer;
