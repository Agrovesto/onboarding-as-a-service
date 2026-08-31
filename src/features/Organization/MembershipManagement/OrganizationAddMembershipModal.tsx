import { ChevronDown, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { Add_Membership_Icon, Email_Icon, Phone_Icon } from '@/assets/images';
import Drawer from '@/components/ui/Drawer';
import { useAppSelector } from '@/hooks';
import type { Cities, CitiesResponse, States, StatesResponse, WardResponse, Wards } from '@/services/admin/agents/types';
import { getMembershipTypes } from '@/services/agent';
import type { MembershipType } from '@/services/agent/type';
import { createOrganizationMembership } from '@/services/organization';
import type { CreateOrganizationMembershipPayload } from '@/services/organization/type';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';
import {
  getPhoneNumberValidationMessage,
  PHONE_NUMBER_DIGIT_LENGTH,
  sanitizePhoneNumber,
} from '@/utils/phoneNumber';

interface OrganizationAddMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const OrganizationAddMembershipModal = ({
  isOpen,
  onClose,
  onSuccess,
}: OrganizationAddMembershipModalProps) => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [membershipTypes, setMembershipTypes] = useState<MembershipType[]>([]);

  const [membershipName, setMembershipName] = useState('');
  const [membershipTypeId, setMembershipTypeId] = useState<number | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);

  const stateDropdownRef = useRef<HTMLDivElement>(null);
  const lgaDropdownRef = useRef<HTMLDivElement>(null);
  const wardDropdownRef = useRef<HTMLDivElement>(null);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setMembershipName('');
      setMembershipTypeId(null);
      setFirstName('');
      setLastName('');
      setPhoneNumber('');
      setEmail('');
      setGender('');
      setSelectedState(null);
      setSelectedLga(null);
      setSelectedWard(null);
      setStateSearchTerm('');
      setLgaSearchTerm('');
      setWardSearchTerm('');
      setCities([]);
      setWards([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const getStates = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response: StatesResponse = await sharedApis.getStates({ businessCode });
        setStates(response.data);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    if (isOpen) {
      void getStates();
    }
  }, [isOpen, businessCode]);

  useEffect(() => {
    const fetchMembershipTypes = async (): Promise<void> => {
      if (!businessCode) return;
      try {
        const response = await getMembershipTypes({ businessCode });
        setMembershipTypes(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        console.error('Error fetching membership types:', error);
        setMembershipTypes([]);
      }
    };
    if (isOpen && businessCode) {
      void fetchMembershipTypes();
    }
  }, [isOpen, businessCode]);

  useEffect(() => {
    const getCities = async (): Promise<void> => {
      if (!selectedState?.stateId || !businessCode) {
        setCities([]);
        setSelectedLga(null);
        return;
      }
      try {
        const response: CitiesResponse = await sharedApis.getCities({
          stateId: Number(selectedState.stateId),
          businessCode,
        });
        setCities(response.data);
      } catch (error) {
        console.error('Error fetching cities:', error);
      }
    };
    if (isOpen) {
      void getCities();
    }
  }, [selectedState, isOpen, businessCode]);

  useEffect(() => {
    const getWards = async (): Promise<void> => {
      if (!selectedLga?.lgaId || !businessCode) {
        setWards([]);
        setSelectedWard(null);
        return;
      }
      try {
        const response: WardResponse = await sharedApis.getWards({
          lgaId: Number(selectedLga.lgaId),
          businessCode,
        });
        setWards(response.data);
      } catch (error) {
        console.error('Error fetching wards:', error);
      }
    };
    if (isOpen) {
      void getWards();
    }
  }, [selectedLga, isOpen, businessCode]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      const target = event.target as Node;
      if (stateDropdownRef.current && !stateDropdownRef.current.contains(target)) {
        setIsStateDropdownOpen(false);
      }
      if (lgaDropdownRef.current && !lgaDropdownRef.current.contains(target)) {
        setIsLgaDropdownOpen(false);
      }
      if (wardDropdownRef.current && !wardDropdownRef.current.contains(target)) {
        setIsWardDropdownOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(target)) {
        setIsTypeDropdownOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const filteredStates = states.filter((state) =>
    state.state.toLowerCase().includes(stateSearchTerm.toLowerCase()),
  );
  const filteredLgas = cities.filter((lga) =>
    lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase()),
  );
  const filteredWards = wards.filter((ward) =>
    ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase()),
  );
  const selectedMembershipType = membershipTypes.find((type) => type.id === membershipTypeId);

  const handleSubmit = async (): Promise<void> => {
    if (!businessCode) {
      toast.error('Business code is required');
      return;
    }
    if (!membershipName.trim()) {
      toast.error('Please enter membership name');
      return;
    }
    if (!membershipTypeId) {
      toast.error('Please select membership type');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      toast.error('Please enter leader first and last name');
      return;
    }
    const phoneError = getPhoneNumberValidationMessage(phoneNumber, 'required');
    if (phoneError) {
      toast.error(phoneError);
      return;
    }
    // if (!email.trim()) {
    //   toast.error('Please enter email');
    //   return;
    // }
    if (!gender) {
      toast.error('Please select gender');
      return;
    }
    if (!selectedState || !selectedLga || !selectedWard) {
      toast.error('Please select State, LGA, and Ward');
      return;
    }

    setIsLoading(true);
    try {
      const payload: CreateOrganizationMembershipPayload = {
        isLeaderAFarmer: false,
        memberShipTypeId: membershipTypeId,
        name: membershipName.trim(),
        location: selectedWard.name,
        state: selectedState.state,
        lga: selectedLga.name,
        ward: selectedWard.name,
        email: email.trim(),
        phoneNumber: sanitizePhoneNumber(phoneNumber),
        membershipLeaderFirstName: firstName.trim(),
        membershipLeaderMiddleName: '',
        membershipLeaderLastName: lastName.trim(),
        membershipLeaderGender: gender,
      };

      const response = await createOrganizationMembership(
        { businessCode, userType: UserType.MEMBERSHIP },
        payload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to create membership');
        return;
      }
      toast.success(response.message || 'Membership created successfully');
      onSuccess?.();
      onClose();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(message ?? 'Failed to create membership');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex h-full flex-col">
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <div className="mb-4 flex items-center justify-center">
            <img src={Add_Membership_Icon} alt="Membership Icon" />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">
            Add Membership
          </h2>
          <p className="text-[14px] text-[#686868]">
            Register a new Membership to enable farmer linkage and grant distribution
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Field label="Membership name">
            <input
              type="text"
              value={membershipName}
              onChange={(event) => setMembershipName(event.target.value)}
              placeholder="Enter name of Membership"
              className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[14px] outline-none focus:border-[#059669]"
            />
          </Field>
          <Field label="Membership type">
            <div className="relative" ref={typeDropdownRef}>
              <button
                type="button"
                onClick={() => setIsTypeDropdownOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-left"
              >
                <span className={`text-[14px] ${selectedMembershipType ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                  {selectedMembershipType?.name ?? 'Select'}
                </span>
                <ChevronDown className={`h-4 w-4 text-[#686868] ${isTypeDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isTypeDropdownOpen && (
                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
                  {membershipTypes.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => {
                        setMembershipTypeId(type.id);
                        setIsTypeDropdownOpen(false);
                      }}
                      className="block w-full px-4 py-2 text-left text-[14px] text-[#1e1e1e] hover:bg-[#f9f9f9]"
                    >
                      {type.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Field>

          <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Membership leader information</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="First name">
              <input type="text" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Enter first name" className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[14px] outline-none focus:ring-2 focus:ring-[#059669]" />
            </Field>
            <Field label="Last name">
              <input type="text" value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Enter last name" className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[14px] outline-none focus:ring-2 focus:ring-[#059669]" />
            </Field>
          </div>
          <Field label="Phone number">
            <div className="relative">
              <img src={Phone_Icon} alt="Phone" className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" />
              <input
                type="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(sanitizePhoneNumber(event.target.value))}
                maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                placeholder="Enter phone number"
                className="w-full rounded-[12px] border border-[#e4e4e6] py-3 pl-10 pr-4 text-[14px] outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </Field>
          <Field label="Email">
            <div className="relative">
              <img src={Email_Icon} alt="Email" className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter email"
                className="w-full rounded-[12px] border border-[#e4e4e6] py-3 pl-10 pr-4 text-[14px] outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </Field>
          <Field label="Gender">
            <select value={gender} onChange={(event) => setGender(event.target.value)} className="w-full rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-[14px] outline-none focus:ring-2 focus:ring-[#059669]">
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SearchableDropdown
              label="State"
              isOpen={isStateDropdownOpen}
              setIsOpen={setIsStateDropdownOpen}
              dropdownRef={stateDropdownRef}
              selectedText={selectedState?.state ?? 'Select'}
              searchValue={stateSearchTerm}
              setSearchValue={setStateSearchTerm}
              searchPlaceholder="Search state..."
              options={filteredStates.map((state) => ({ key: String(state.stateId), label: state.state, value: state }))}
              onSelect={(value) => {
                setSelectedState(value as States);
                setSelectedLga(null);
                setSelectedWard(null);
              }}
            />
            <SearchableDropdown
              label="LGA"
              isOpen={isLgaDropdownOpen}
              setIsOpen={setIsLgaDropdownOpen}
              dropdownRef={lgaDropdownRef}
              selectedText={selectedLga?.name ?? 'Select'}
              searchValue={lgaSearchTerm}
              setSearchValue={setLgaSearchTerm}
              searchPlaceholder="Search LGA..."
              options={filteredLgas.map((lga) => ({ key: String(lga.lgaId), label: lga.name, value: lga }))}
              onSelect={(value) => {
                setSelectedLga(value as Cities);
                setSelectedWard(null);
              }}
            />
            <SearchableDropdown
              label="Ward"
              isOpen={isWardDropdownOpen}
              setIsOpen={setIsWardDropdownOpen}
              dropdownRef={wardDropdownRef}
              selectedText={selectedWard?.name ?? 'Select'}
              searchValue={wardSearchTerm}
              setSearchValue={setWardSearchTerm}
              searchPlaceholder="Search ward..."
              options={filteredWards.map((ward) => ({ key: String(ward.wardId), label: ward.name, value: ward }))}
              onSelect={(value) => setSelectedWard(value as Wards)}
            />
          </div>
        </div>

        <div className="flex gap-3 border-t border-[#e4e4e6] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isLoading}
            className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857] disabled:opacity-60"
          >
            {isLoading ? 'Saving...' : 'Save Membership'}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

interface FieldProps {
  label: string;
  children: React.ReactNode;
}
const Field = ({ label, children }: FieldProps) => (
  <div>
    <label className="mb-2 block text-[14px] font-medium text-[#686868]">{label}</label>
    {children}
  </div>
);

interface SearchableDropdownProps {
  label: string;
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  selectedText: string;
  searchValue: string;
  setSearchValue: (value: string) => void;
  searchPlaceholder: string;
  options: Array<{ key: string; label: string; value: unknown }>;
  onSelect: (value: unknown) => void;
}
const SearchableDropdown = ({
  label,
  isOpen,
  setIsOpen,
  dropdownRef,
  selectedText,
  searchValue,
  setSearchValue,
  searchPlaceholder,
  options,
  onSelect,
}: SearchableDropdownProps) => (
  <div>
    <label className="mb-2 block text-[14px] font-medium text-[#686868]">{label}</label>
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-[12px] border border-[#e4e4e6] px-4 py-3 text-left"
      >
        <span className={`text-[14px] ${selectedText === 'Select' ? 'text-[#b9b9b9]' : 'text-[#1e1e1e]'}`}>{selectedText}</span>
        <ChevronDown className={`h-4 w-4 text-[#686868] ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-[12px] border border-[#e4e4e6] bg-white shadow-lg">
          <div className="sticky top-0 border-b border-[#e4e4e6] bg-white p-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9b9b9]" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                className="w-full rounded-[8px] border border-[#e4e4e6] py-1.5 pl-8 pr-2 text-[13px] outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </div>
          {options.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => {
                onSelect(option.value);
                setIsOpen(false);
                setSearchValue('');
              }}
              className="block w-full px-4 py-2 text-left text-[14px] text-[#1e1e1e] hover:bg-[#f9f9f9]"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
);

export default OrganizationAddMembershipModal;
