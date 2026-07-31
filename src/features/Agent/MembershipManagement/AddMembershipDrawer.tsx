import { ChevronDown, Search } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Add_Membership_Icon, Email_Icon, Phone_Icon } from '@/assets/images';
import Drawer from '@/components/ui/Drawer';
import { Cities, States, Wards, StatesResponse, CitiesResponse, WardResponse } from '@/services/admin/agents/types';
import { createMembership, getMembershipTypes } from '@/services/agent';
import { CreateMembershipPayload, MembershipType } from '@/services/agent/type';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';
import {
  getPhoneNumberValidationMessage,
  PHONE_NUMBER_DIGIT_LENGTH,
  PHONE_NUMBER_INVALID_MESSAGE,
  sanitizePhoneNumber,
  validatePhoneNumber,
} from '@/utils/phoneNumber';

interface AddMembershipDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const AddMembershipDrawer = ({ isOpen, onClose, onSuccess }: AddMembershipDrawerProps) => {
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [membershipTypes, setMembershipTypes] = useState<MembershipType[]>([]);

  // Form fields
  const [membershipName, setMembershipName] = useState('');
  const [membershipTypeId, setMembershipTypeId] = useState<number | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');

  // Location fields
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

  // Reset form when drawer closes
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

  // Fetch states on mount
  useEffect(() => {
    const getStates = async () => {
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

  // Fetch membership types when drawer opens
  useEffect(() => {
    const fetchMembershipTypes = async () => {
      if (!businessCode) return;
      try {
        const response = await getMembershipTypes({ businessCode });
        const { data } = response;
        setMembershipTypes(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching membership types:', error);
        setMembershipTypes([]);
      }
    };
    if (isOpen && businessCode) {
      void fetchMembershipTypes();
    }
  }, [isOpen, businessCode]);

  // Fetch cities when state is selected
  useEffect(() => {
    const getCities = async () => {
      if (selectedState?.stateId && businessCode) {
        try {
          const response: CitiesResponse = await sharedApis.getCities({
            stateId: Number(selectedState.stateId),
            businessCode,
          });
          setCities(response.data);
        } catch (error) {
          console.error('Error fetching cities:', error);
        }
      } else {
        setCities([]);
        setSelectedLga(null);
      }
    };
    if (isOpen && selectedState) {
      void getCities();
    }
  }, [selectedState, isOpen, businessCode]);

  // Fetch wards when LGA is selected
  useEffect(() => {
    const getWards = async () => {
      if (selectedLga?.lgaId && businessCode) {
        try {
          const response: WardResponse = await sharedApis.getWards({
            lgaId: Number(selectedLga.lgaId),
            businessCode,
          });
          setWards(response.data);
        } catch (error) {
          console.error('Error fetching wards:', error);
        }
      } else {
        setWards([]);
        setSelectedWard(null);
      }
    };
    if (isOpen && selectedLga) {
      void getWards();
    }
  }, [selectedLga, isOpen, businessCode]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (stateDropdownRef.current && !stateDropdownRef.current.contains(event.target as Node)) {
        setIsStateDropdownOpen(false);
      }
      if (lgaDropdownRef.current && !lgaDropdownRef.current.contains(event.target as Node)) {
        setIsLgaDropdownOpen(false);
      }
      if (wardDropdownRef.current && !wardDropdownRef.current.contains(event.target as Node)) {
        setIsWardDropdownOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(event.target as Node)) {
        setIsTypeDropdownOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  // Filter functions
  const filteredStates = states.filter((state) =>
    state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const filteredLgas = cities.filter((lga) =>
    lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );
  const filteredWards = wards.filter((ward) =>
    ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
  );

  const selectedMembershipType = membershipTypes.find((type) => type.id === membershipTypeId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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

    if (!email.trim()) {
      toast.error('Please enter email');
      return;
    }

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
      const payload: CreateMembershipPayload = {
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

      await createMembership(
        {
          businessCode,
          userType: UserType.MEMBERSHIP,
        },
        payload
      );

      toast.success('Membership created successfully');
      onSuccess?.();
      onClose();
    } catch (error: unknown) {
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      console.error('Error creating membership:', error);
      toast.error(errorMessage ?? 'Failed to create membership');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-6 pt-4 pb-6 border-b border-[#e4e4e6]">
          <div className="flex items-center justify-center mb-4">
            <div className="">
              <img src={Add_Membership_Icon} alt="Membership Icon" className="" />
            </div>
          </div>
          <h1 className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">Add Membership</h1>
          <p className="text-[#686868] text-[13px] text-center">
            Register a new Membership to enable farmer linkage and grant distribution
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
            {/* Membership name */}
            <div>
              <label className="block text-[#686868] text-[14px] font-medium mb-2">
                Membership name
              </label>
              <input
                type="text"
                value={membershipName}
                onChange={(e) => setMembershipName(e.target.value)}
                placeholder="Enter name of Membership"
                className="w-full px-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                required
              />
            </div>

            {/* Membership type */}
            <div>
              <label className="block text-[#686868] text-[14px] font-medium mb-2">
                Membership type
              </label>
              <div className="relative" ref={typeDropdownRef}>
                <div
                  className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                  onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsTypeDropdownOpen(!isTypeDropdownOpen);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Select membership type"
                >
                  <span className={`text-[14px] ${selectedMembershipType ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                    {selectedMembershipType?.name ?? 'Select'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isTypeDropdownOpen ? 'rotate-180' : ''}`} />
                </div>

                {isTypeDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                    {membershipTypes.map((type) => (
                      <div
                        key={type.id}
                        className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                        onClick={() => {
                          setMembershipTypeId(type.id);
                          setIsTypeDropdownOpen(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setMembershipTypeId(type.id);
                            setIsTypeDropdownOpen(false);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Select ${type.name}`}
                      >
                        {type.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Membership leader information */}
            <div>
              <label className="block text-[#1e1e1e] text-[16px] font-semibold mb-4">
                Membership leader information
              </label>

              <div className="space-y-4">
                {/* First name and Last name */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#686868] text-[14px] font-medium mb-2">
                      First name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Enter first name"
                      className="w-full px-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[#686868] text-[14px] font-medium mb-2">
                      Last name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Enter last name"
                      className="w-full px-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                      required
                    />
                  </div>
                </div>

              
              <div className="grid grid-cols-2 gap-4">
                {/* Email */}
                <div>
                  <label className="block text-[#686868] text-[14px] font-medium mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <img src={Email_Icon} alt="Email" className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#b9b9b9]" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email"
                      className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                      required
                    />
                  </div>
                </div>



                {/* Phone number */}
                <div>
                  <label className="block text-[#686868] text-[14px] font-medium mb-2">
                    Phone number
                  </label>
                  <div className="relative">
                    <img src={Phone_Icon} alt="Phone" className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#b9b9b9]" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={PHONE_NUMBER_DIGIT_LENGTH}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(sanitizePhoneNumber(e.target.value))}
                      placeholder="Enter 11-digit phone number"
                      className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent"
                      required
                    />
                  </div>
                  {phoneNumber.length > 0 && !validatePhoneNumber(phoneNumber) && (
                    <p className="mt-1 text-[13px] text-[#dc2626]">{PHONE_NUMBER_INVALID_MESSAGE}</p>
                  )}
                </div>
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-[#686868] text-[14px] font-medium mb-2">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-4 py-2 border border-[#e4e4e6] rounded-[12px] text-[#1e1e1e] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#059669] focus:border-transparent bg-white"
                    required
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Location fields */}
            <div className="space-y-4">
              {/* State */}
              <div>
                <label className="block text-[#686868] text-[14px] font-medium mb-2">State</label>
                <div className="relative" ref={stateDropdownRef}>
                  <div
                    className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                    onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsStateDropdownOpen(!isStateDropdownOpen);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label="Select state"
                  >
                    <span className={`text-[14px] ${selectedState ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                      {selectedState?.state ?? 'Select'}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isStateDropdownOpen ? 'rotate-180' : ''}`} />
                  </div>

                  {isStateDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                      <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                        <div className="relative">
                          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                          <input
                            type="text"
                            placeholder="Search state..."
                            value={stateSearchTerm}
                            onChange={(e) => setStateSearchTerm(e.target.value)}
                            className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      {filteredStates.map((state) => (
                        <div
                          key={state.stateId}
                          className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                          onClick={() => {
                            setSelectedState(state);
                            setIsStateDropdownOpen(false);
                            setStateSearchTerm('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedState(state);
                              setIsStateDropdownOpen(false);
                              setStateSearchTerm('');
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select ${state.state}`}
                        >
                          {state.state}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* LGA */}
              {selectedState && (
                <div>
                  <label className="block text-[#686868] text-[14px] font-medium mb-2">LGA</label>
                  <div className="relative" ref={lgaDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsLgaDropdownOpen(!isLgaDropdownOpen);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Select LGA"
                    >
                      <span className={`text-[14px] ${selectedLga ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedLga?.name ?? 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isLgaDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {isLgaDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                        <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                          <div className="relative">
                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                            <input
                              type="text"
                              placeholder="Search LGA..."
                              value={lgaSearchTerm}
                              onChange={(e) => setLgaSearchTerm(e.target.value)}
                              className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        </div>
                        {filteredLgas.map((lga) => (
                          <div
                            key={lga.lgaId}
                            className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                            onClick={() => {
                              setSelectedLga(lga);
                              setIsLgaDropdownOpen(false);
                              setLgaSearchTerm('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedLga(lga);
                                setIsLgaDropdownOpen(false);
                                setLgaSearchTerm('');
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            aria-label={`Select ${lga.name}`}
                          >
                            {lga.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Ward */}
              {selectedLga && (
                <div>
                  <label className="block text-[#686868] text-[14px] font-medium mb-2">Ward</label>
                  <div className="relative" ref={wardDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-4 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsWardDropdownOpen(!isWardDropdownOpen);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Select ward"
                    >
                      <span className={`text-[14px] ${selectedWard ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedWard?.name ?? 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isWardDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {isWardDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-y-auto">
                        <div className="p-2 sticky top-0 bg-white border-b border-[#e4e4e6]">
                          <div className="relative">
                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                            <input
                              type="text"
                              placeholder="Search ward..."
                              value={wardSearchTerm}
                              onChange={(e) => setWardSearchTerm(e.target.value)}
                              className="w-full pl-8 pr-2 py-1.5 border border-[#e4e4e6] rounded-[8px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        </div>
                        {filteredWards.map((ward) => (
                          <div
                            key={ward.wardId}
                            className="px-4 py-2 hover:bg-[#f9f9f9] cursor-pointer text-[14px] text-[#1e1e1e]"
                            onClick={() => {
                              setSelectedWard(ward);
                              setIsWardDropdownOpen(false);
                              setWardSearchTerm('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedWard(ward);
                                setIsWardDropdownOpen(false);
                                setWardSearchTerm('');
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            aria-label={`Select ${ward.name}`}
                          >
                            {ward.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between gap-4 bg-white">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 w-full border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={(e) => void handleSubmit(e)}
            disabled={isLoading}
            className="px-4 py-2 w-full bg-[#059669] rounded-[12px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Saving...' : 'Save Membership'}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default AddMembershipDrawer;
