import { useState, useEffect, useRef, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { ChevronDown, Search, X } from 'lucide-react';
import { Link_Farmer_To_Coop_Icon } from '@/assets/images';
import { getCooperativesFromAgent, assignFarmerToCooperative } from '@/services/agent';
import toast from 'react-hot-toast';
import { CooperativeFromAgent } from '@/services/agent/type';


interface LinkCooperativeModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  farmerId: number;
  onSuccess?: () => void;
}

const LinkCooperativeModal = ({
  isOpen,
  onClose,
  businessCode,
  farmerId,
  onSuccess,
}: LinkCooperativeModalProps) => {
  const [cooperatives, setCooperatives] = useState<CooperativeFromAgent[]>([]);
  const [isLoadingCooperatives, setIsLoadingCooperatives] = useState(false);
  const [selectedCooperativeId, setSelectedCooperativeId] = useState<string | null>(null);
  const [isLinking, setIsLinking] = useState(false);
  const [isCoopDropdownOpen, setIsCoopDropdownOpen] = useState(false);
  const [coopSearchTerm, setCoopSearchTerm] = useState('');
  const coopDropdownRef = useRef<HTMLDivElement>(null);

  // Fetch cooperatives when modal opens
  useEffect(() => {
    const fetchCooperatives = async () => {
      if (isOpen && businessCode) {
        setIsLoadingCooperatives(true);
        try {
          const response = await getCooperativesFromAgent({ businessCode });
          setCooperatives(response.data);
          console.log(response.data);
        } catch (error) {
          console.error('Error fetching cooperatives:', error);
          toast.error('Failed to load cooperatives');
        } finally {
          setIsLoadingCooperatives(false);
        }
      }
    };

    fetchCooperatives();
  }, [isOpen, businessCode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (coopDropdownRef.current && !coopDropdownRef.current.contains(event.target as Node)) {
        setIsCoopDropdownOpen(false);
      }
    };

    if (isCoopDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isCoopDropdownOpen]);

  // Reset modal state when it closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedCooperativeId(null);
      setCoopSearchTerm('');
      setIsCoopDropdownOpen(false);
    }
  }, [isOpen]);

  const filteredCooperatives = cooperatives.filter((coop) =>
    coop.name.toLowerCase().includes(coopSearchTerm.toLowerCase())
  );

  const selectedCooperative = cooperatives.find((coop) => String(coop.id) === selectedCooperativeId);

  const handleLinkCooperative = async () => {
    if (!selectedCooperativeId) {
      toast.error('Please select a cooperative');
      return;
    }

    if (!farmerId || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsLinking(true);
    try {
      await assignFarmerToCooperative({
        businessCode,
        cooperativeIds: [selectedCooperativeId],
        farmerId
      });
      toast.success('Farmer linked to cooperative successfully');
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: unknown) {
      console.error('Error linking farmer to cooperative:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(errorMessage || 'Failed to link farmer to cooperative');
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
              <Dialog.Panel className="w-full max-w-[539px] transform overflow-hidden rounded-[16px] bg-white text-left align-middle shadow-xl transition-all">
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
                    <img src={Link_Farmer_To_Coop_Icon} alt="link farmer to cooperative" className="w-16 h-16" />
                  </div>

                  {/* Title */}
                  <Dialog.Title
                    as="h3"
                    className="text-[#1e1e1e] text-[20px] font-semibold text-center mb-2"
                  >
                    Link Farmer to Cooperative
                  </Dialog.Title>

                  {/* Description */}
                  <p className="text-[#686868] text-[13px] text-center mb-6">
                    Select a cooperative to associate with this farmer.
                  </p>
                </div>

                {/* Dropdown */}
                <div className="mb-6 bg-[#fcfcfc] p-[16px] border-t border-[#e4e4e6]">
                  <label className="block text-[#686868] text-[13px] mb-2">Select cooperative</label>
                  <div className="relative" ref={coopDropdownRef}>
                    <div
                      className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white hover:border-[#059669] transition-colors"
                      onClick={() => setIsCoopDropdownOpen(!isCoopDropdownOpen)}
                    >
                      <span className={`text-[13px] ${selectedCooperative ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                        {selectedCooperative?.name || 'Select'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-[#686868] transition-transform ${isCoopDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {isCoopDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
                        <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                          <div className="relative">
                            <input
                              type="text"
                              value={coopSearchTerm}
                              onChange={(e) => setCoopSearchTerm(e.target.value)}
                              className="w-full px-3 py-2 pl-8 pr-4 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                              placeholder="Search cooperatives..."
                              onClick={(e) => e.stopPropagation()}
                            />
                            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                          </div>
                        </div>
                        {isLoadingCooperatives ? (
                          <div className="px-3 py-4 text-center text-[#686868] text-[13px]">
                            Loading cooperatives...
                          </div>
                        ) : filteredCooperatives.length > 0 ? (
                          filteredCooperatives.map((coop) => (
                            <div
                              key={coop.id}
                              className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px] text-[#1e1e1e]"
                              onClick={() => {
                                setSelectedCooperativeId(String(coop.id));
                                setIsCoopDropdownOpen(false);
                                setCoopSearchTerm('');
                              }}
                            >
                              {coop.name}
                            </div>
                          ))
                        ) : (
                          <div className="px-3 py-4 text-center text-[#686868] text-[13px]">
                            No cooperatives found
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
                    onClick={handleLinkCooperative}
                    disabled={!selectedCooperativeId || isLinking}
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
                      'Link cooperative'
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

export default LinkCooperativeModal;
