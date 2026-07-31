import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useState, useEffect, useRef, Fragment } from 'react';
import toast from 'react-hot-toast';

import { Add_Location_Icon } from '@/assets/images';
import { States, StatesResponse, Cities, CitiesResponse, Wards, WardResponse } from '@/services/admin/agents/types';
import { sharedApis } from '@/services/shared';

interface EditLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string;
  currentLocation: {
    state: string;
    lga: string;
    ward: string;
  };
  onSave: (location: { state: string; lga: string; ward: string }) => void;
  isSaving?: boolean;
}

const EditLocationModal = ({
  isOpen,
  onClose,
  businessCode,
  currentLocation,
  onSave,
  isSaving = false,
}: EditLocationModalProps) => {
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');

  const stateDropdownRef = useRef<HTMLDivElement>(null);
  const lgaDropdownRef = useRef<HTMLDivElement>(null);
  const wardDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch states on mount
  useEffect(() => {
    const getStates = async () => {
      if (!businessCode) return;
      try {
        const response: StatesResponse = await sharedApis.getStates({ businessCode });
        setStates(response.data || []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    if (isOpen) {
      void getStates();
    }
  }, [isOpen, businessCode]);

  // Initialize selected values from current location
  useEffect(() => {
    if (isOpen && currentLocation) {
      // Find matching state
      const state = states.find((s) => s.state === currentLocation.state);
      if (state) {
        setSelectedState(state);
      }
    }
  }, [isOpen, currentLocation, states]);

  // Fetch cities when state is selected
  useEffect(() => {
    const getCities = async () => {
      if (selectedState?.stateId && businessCode) {
        try {
          const response: CitiesResponse = await sharedApis.getCities({
            stateId: Number(selectedState.stateId),
            businessCode,
          });
          setCities(response.data || []);
          
          // Find matching LGA
          const lga = response.data.find((c) => c.name === currentLocation.lga);
          if (lga) {
            setSelectedLga(lga);
          }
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
  }, [selectedState, isOpen, currentLocation.lga, businessCode]);

  // Fetch wards when LGA is selected
  useEffect(() => {
    const getWards = async () => {
      if (selectedLga?.lgaId && businessCode) {
        try {
          const response: WardResponse = await sharedApis.getWards({
            lgaId: Number(selectedLga.lgaId),
            businessCode,
          });
          setWards(response.data || []);
          
          // Find matching ward
          const ward = response.data.find((w) => w.name === currentLocation.ward);
          if (ward) {
            setSelectedWard(ward);
          }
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
  }, [selectedLga, isOpen, currentLocation.ward, businessCode]);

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
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setStateSearchTerm('');
      setLgaSearchTerm('');
      setWardSearchTerm('');
      setIsStateDropdownOpen(false);
      setIsLgaDropdownOpen(false);
      setIsWardDropdownOpen(false);
    }
  }, [isOpen]);

  const filteredStates = states.filter((state) =>
    state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );

  const filteredLgas = cities.filter((lga) =>
    lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );

  const filteredWards = wards.filter((ward) =>
    ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
  );

  const handleSave = () => {
    if (!selectedState || !selectedLga || !selectedWard) {
      toast.error('Please select State, LGA, and Ward');
      return;
    }

    onSave({
      state: selectedState.state,
      lga: selectedLga.name,
      ward: selectedWard.name,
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
              <Dialog.Panel className="w-full max-w-[539px] transform overflow-auto rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
              <div className="px-[16px] py-[24px]">
                                 {/* Close Button */}
                                 <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-[#686868] hover:text-[#1e1e1e] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {/* Icon */}
                  <div className="flex justify-center my-[24px]">
                    <img src={Add_Location_Icon} alt="link farmer to membership" className="w-16 h-16" />
                  </div>

                  {/* Title */}
                  <Dialog.Title
                    as="h3"
                    className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2"
                  >
                    Edit Farmer Location
                  </Dialog.Title>

                  {/* Description */}
                  <p className="text-[#686868] text-[16px] text-center mb-6">
                    Update the farmer&apos;s location details
                  </p>
                </div>
                {/* Form Fields */}
                <div className="pb-6 bg-[#fcfcfc] p-[16px] border-t border-[#e4e4e6] flex flex-col gap-4">
                  {/* State Dropdown */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      State
                    </label>
                    <div className="relative" ref={stateDropdownRef}>
                      <button
                        type="button"
                        onClick={() => {
                          setIsStateDropdownOpen(!isStateDropdownOpen);
                          setIsLgaDropdownOpen(false);
                          setIsWardDropdownOpen(false);
                        }}
                        className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:border-[#059669]"
                      >
                        <span className={selectedState ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {selectedState ? selectedState.state : 'Select'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#686868] transition-transform ${
                            isStateDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isStateDropdownOpen && (
                        <div className="absolute z-10 w-full mt-2 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-hidden">
                          <div className="p-2 border-b border-[#e4e4e6]">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#989898]" />
                              <input
                                type="text"
                                placeholder="Search state..."
                                value={stateSearchTerm}
                                onChange={(e) => setStateSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[8px] focus:outline-none focus:border-[#059669] text-[13px]"
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {filteredStates.length > 0 ? (
                              filteredStates.map((state) => (
                                <button
                                  key={state.stateId}
                                  type="button"
                                  onClick={() => {
                                    setSelectedState(state);
                                    setIsStateDropdownOpen(false);
                                    setStateSearchTerm('');
                                    setSelectedLga(null);
                                    setSelectedWard(null);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[13px] text-[#1e1e1e]"
                                >
                                  {state.state}
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-2 text-[13px] text-[#686868]">
                                No states found
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* LGA Dropdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      LGA
                    </label>
                    <div className="relative" ref={lgaDropdownRef}>
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedState) {
                            toast.error('Please select a state first');
                            return;
                          }
                          setIsLgaDropdownOpen(!isLgaDropdownOpen);
                          setIsStateDropdownOpen(false);
                          setIsWardDropdownOpen(false);
                        }}
                        disabled={!selectedState}
                        className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:border-[#059669] disabled:bg-[#f7f7f7] disabled:cursor-not-allowed"
                      >
                        <span className={selectedLga ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {selectedLga ? selectedLga.name : 'Select'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#686868] transition-transform ${
                            isLgaDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isLgaDropdownOpen && selectedState && (
                        <div className="absolute z-10 w-full mt-2 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-hidden">
                          <div className="p-2 border-b border-[#e4e4e6]">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#989898]" />
                              <input
                                type="text"
                                placeholder="Search LGA..."
                                value={lgaSearchTerm}
                                onChange={(e) => setLgaSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[8px] focus:outline-none focus:border-[#059669] text-[13px]"
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {filteredLgas.length > 0 ? (
                              filteredLgas.map((lga) => (
                                <button
                                  key={lga.lgaId}
                                  type="button"
                                  onClick={() => {
                                    setSelectedLga(lga);
                                    setIsLgaDropdownOpen(false);
                                    setLgaSearchTerm('');
                                    setSelectedWard(null);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[13px] text-[#1e1e1e]"
                                >
                                  {lga.name}
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-2 text-[13px] text-[#686868]">
                                No LGAs found
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ward Dropdown */}
                  <div>
                    <label className="block text-[14px] font-medium text-[#686868] mb-2">
                      Ward
                    </label>
                    <div className="relative" ref={wardDropdownRef}>
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedLga) {
                            toast.error('Please select an LGA first');
                            return;
                          }
                          setIsWardDropdownOpen(!isWardDropdownOpen);
                          setIsStateDropdownOpen(false);
                          setIsLgaDropdownOpen(false);
                        }}
                        disabled={!selectedLga}
                        className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:border-[#059669] disabled:bg-[#f7f7f7] disabled:cursor-not-allowed"
                      >
                        <span className={selectedWard ? 'text-[#1e1e1e]' : 'text-[#989898]'}>
                          {selectedWard ? selectedWard.name : 'Select'}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#686868] transition-transform ${
                            isWardDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isWardDropdownOpen && selectedLga && (
                        <div className="absolute z-10 w-full mt-2 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-hidden">
                          <div className="p-2 border-b border-[#e4e4e6]">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#989898]" />
                              <input
                                type="text"
                                placeholder="Search ward..."
                                value={wardSearchTerm}
                                onChange={(e) => setWardSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-[#e4e4e6] rounded-[8px] focus:outline-none focus:border-[#059669] text-[13px]"
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {filteredWards.length > 0 ? (
                              filteredWards.map((ward) => (
                                <button
                                  key={ward.wardId}
                                  type="button"
                                  onClick={() => {
                                    setSelectedWard(ward);
                                    setIsWardDropdownOpen(false);
                                    setWardSearchTerm('');
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[13px] text-[#1e1e1e]"
                                >
                                  {ward.name}
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-2 text-[13px] text-[#686868]">
                                No wards found
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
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
                    onClick={handleSave}
                    disabled={isSaving || !selectedState || !selectedLga || !selectedWard}
                    className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194]  hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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

export default EditLocationModal;
