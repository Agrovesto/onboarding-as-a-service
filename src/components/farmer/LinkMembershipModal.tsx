import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useState, useEffect, useRef, Fragment } from 'react';
import toast from 'react-hot-toast';

import { Link_Farmer_To_Coop_Icon } from '@/assets/images';
import { assignFarmerToMembership, getMemberships } from '@/services/agent';
import { Membership } from '@/services/agent/type'; 


interface LinkMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  Id: number;
  onSuccess?: () => void;
}

const LinkMembershipModal = ({
  isOpen,
  onClose,
  businessCode,
  Id,
  onSuccess,
}: LinkMembershipModalProps) => {
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [isLoadingMemberships, setIsLoadingMemberships] = useState(false);
  const [selectedMembershipId, setSelectedMembershipId] = useState<string | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  const [isMembershipDropdownOpen, setIsMembershipDropdownOpen] = useState(false);
  const [membershipSearchTerm, setMembershipSearchTerm] = useState('');
  const membershipDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch memberships when modal opens
  useEffect(() => {
    const fetchMemberships = async () => {
      if (isOpen && businessCode) {
        setIsLoadingMemberships(true);
        try {
          const response = await getMemberships({ businessCode });
          setMemberships(response.data);
        } catch (error) {
          console.error('Error fetching memberships:', error);
          toast.error('Failed to load memberships');
        } finally {
          setIsLoadingMemberships(false);
        }
      }
    };

    fetchMemberships();
  }, [isOpen, businessCode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (membershipDropdownRef.current && !membershipDropdownRef.current.contains(event.target as Node)) {
        setIsMembershipDropdownOpen(false);
      }
    };

    if (isMembershipDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isMembershipDropdownOpen]);

  // Reset modal state when it closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedMembershipId(null);
      setMembershipSearchTerm('');
      setIsMembershipDropdownOpen(false);
    }
  }, [isOpen]);

  const filteredMemberships = memberships.filter((membership) =>
    membership.name.toLowerCase().includes(membershipSearchTerm.toLowerCase())
  );

  const selectedMembership = memberships.find((membership) => String(membership.id) === selectedMembershipId);

  const handleLinkCooperative = async () => {
    if (!selectedMembershipId) {
      toast.error('Please select a membership');
      return;
    }

    if (!Id || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsLinking(true);
    try {
      await assignFarmerToMembership({
        businessCode,
        cooperativeIds: [selectedMembershipId],
         Id
      });
      toast.success('Farmer linked to membership successfully');
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: unknown) {
      console.error('Error linking farmer to membership:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage || 'Failed to link farmer to membership');
    } finally {
      setIsLinking(false);
    }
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
          <div className="fixed inset-0 bg-black bg-opacity-40" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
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
                    <img src={Link_Farmer_To_Coop_Icon} alt="link farmer to membership" className="w-16 h-16" />
                  </div>

                  {/* Title */}
                  <Dialog.Title
                    as="h3"
                    className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2"
                  >
                    Link Farmer to  Membership
                  </Dialog.Title>

                  {/* Description */}
                  <p className="text-[#686868] text-[16px] text-center mb-6">
                    Select a membership to associate with this farmer.
                  </p>
                </div>

                {/* Dropdown */}
                <div className="pb-6 bg-[#fcfcfc] p-[16px] border-t border-[#e4e4e6] flex flex-col gap-4">
                  <label className="block text-[#686868] text-[16px] ">Select membership</label>
                  <div className="relative" ref={membershipDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsMembershipDropdownOpen(!isMembershipDropdownOpen)}
                    >
                      <span className={`text-[13px] ${selectedMembership ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedMembership?.name || 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isMembershipDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {isMembershipDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                        <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                          <div className="relative">
                            <input
                              type="text"
                              value={membershipSearchTerm}
                              onChange={(e) => setMembershipSearchTerm(e.target.value)}
                              className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              placeholder="Search memberships..."
                              onClick={(e) => e.stopPropagation()}
                            />
                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                          </div>
                        </div>
                        {isLoadingMemberships ? (
                          <div className="px-3 py-4 text-center text-[#686868] text-[13px]">
                            Loading memberships...
                          </div>
                        ) : filteredMemberships.length > 0 ? (
                          filteredMemberships.map((membership) => (
                            <div
                              key={membership.id}
                              className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px] text-[#1e1e1e]"
                              onClick={() => {
                                setSelectedMembershipId(String(membership.id));
                                setIsMembershipDropdownOpen(false);
                                setMembershipSearchTerm('');
                              }}
                            >
                              {membership.name}
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-4 text-center text-[#686868] text-[13px]">
                            No memberships found
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 p-[16px] border-t border-[#EFEFF3]">
                  <button
                    onClick={onClose}
                    disabled={isLinking}
                    className="flex-1 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => void handleLinkCooperative()}
                    disabled={!selectedMembershipId || isLinking}
                    className="flex-1 px-4 py-2 bg-[#059669] rounded-[16px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isLinking ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                        </svg>
                        Linking...
                      </>
                    ) : (
                      'Link membership'
                    )}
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

export default LinkMembershipModal;
