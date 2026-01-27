import { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { selectUser } from '@/states/slices/authReducer';
import { agentManagementApis } from '@/services/agent';
import { Farmers } from '@/services/agent/type';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import { ChevronDown, MoreHorizontal, Filter } from 'lucide-react';
import { Plus_Icon, Linked_Icon, Unlink_Icon } from '@/assets/images';
import moment from 'moment';
import { Link } from 'react-router-dom';

const FarmersList = () => {
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'Farmers' | 'Farms'>('Farmers');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Fetch farmers
  const getFarmers = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await agentManagementApis.farmersByAgent({
        pageSize,
        pageNumber: page,
        userId: user?.id || '',
        businessCode,
      });
      console.log(response.data);

      const farmersData = Array.isArray(response.data) ? response.data : [];
      setFarmers(farmersData);

      // Calculate total pages (assuming we get total count from API or estimate)
      // If API doesn't return total, we'll use a simple calculation
      const estimatedTotal = farmersData.length === pageSize ? (page * pageSize) + 1 : page * pageSize;
      setTotalPages(Math.max(1, Math.ceil(estimatedTotal / pageSize)));
    } catch (error) {
      console.error('Error fetching farmers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'Farmers') {
      getFarmers(pageNumber);
    }
  }, [pageNumber, activeTab, businessCode, user?.id]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target as Node)) {
        setDropdownIndex(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleDropdown = (index: number) => {
    setDropdownIndex((prev) => (prev === index ? null : index));
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setPageNumber(page);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
    // Refresh farmers list
    getFarmers(pageNumber);
  };

  // Calculate serial number for current page
  const getSerialNumber = (index: number) => {
    return (pageNumber - 1) * pageSize + index + 1;
  };

  // Format date
  const formatDate = (dateString: string) => {
    return moment(dateString).format('MMM DD, YYYY');
  };

  // Check if farmer is linked to cooperative
  const isLinkedToCooperative = (farmer: Farmers) => {
    return farmer.cooperativeStatus === 'Linked';
  };

  // Check if farmer has mapping (placeholder - adjust based on actual data)
  const hasMapping = (farmer: Farmers) => {
    return farmer.mappingStatus === 'Mapped';
  };

  return (
    <div className="w-full">
      {/* Tabs */}
      <div className="border-b border-[#e4e4e6] mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('Farmers')}
            className={`px-4 py-2 text-[13px] font-medium transition-colors ${activeTab === 'Farmers'
                ? 'text-[#059669] border-b-2 border-[#059669]'
                : 'text-[#989898]'
              }`}
          >
            Farmers
          </button>
          <button
            onClick={() => setActiveTab('Farms')}
            className={`px-4 py-2 text-[13px] font-medium transition-colors ${activeTab === 'Farms'
                ? 'text-[#059669] border-b-2 border-[#059669]'
                : 'text-[#989898]'
              }`}
          >
            Farms
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-[#686868] text-[13px] font-medium">
          Manage all farmers in your coverage area
        </p>
        <div className="flex items-center gap-2">
          {/* Filter Button */}
          <button className="bg-white border border-[#e5e5e5] rounded-[16px] px-4 py-2 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.58),0px_0px_0px_1px_#e5e5e5] flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors">
            <Filter className="w-4 h-4 text-[#686868]" />
            <span className="text-[#686868] text-[14px] font-medium">Filter</span>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </button>
          {/* Add Farmer Button */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="bg-[#059669] border border-white rounded-[16px] px-4 py-2 shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48),0px_0px_0px_1px_#10d194] flex items-center gap-2 hover:bg-[#047857] transition-colors"
          >
            <img src={Plus_Icon} alt="Plus Icon" className="w-4 h-4" />
            <span className="text-white text-[14px] font-medium">Add farmer</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {activeTab === 'Farmers' && (
        <div className="bg-white   overflow-hidden">
          {/* Table Header */}
          <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-9 items-center">
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">S/n</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Farmer ID</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Full name</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">State</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">LGA</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Cooperative status</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Mapping status</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Date added</span>
            </div>
            <div className="px-4 py-[10px] text-left">
              <span className="text-[#686868] text-[13px] font-regular">Action</span>
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-[#efeff3]">
            {isLoading ? (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                Loading...
              </div>
            ) : farmers.length > 0 ? (
              farmers.map((farmer, index) => {
                const isLinked = isLinkedToCooperative(farmer);
                const isMapped = hasMapping(farmer);

                return (
                  <div
                    key={farmer.farmerUserId  || index}
                    className="grid grid-cols-9 items-center hover:bg-[#fafafa] transition-colors"
                  >
                    {/* S/n */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{getSerialNumber(index)}</span>
                    </div>

                    {/* Farmer ID */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px] break-words">
                        {farmer.farmerUserId || 'N/A'}
                      </span>
                    </div>

                    {/* Full name */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farmer.fullName || 'N/A'}</span>
                    </div>

                    {/* State */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farmer.state || 'N/A'}</span>
                    </div>

                    {/* LGA */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">{farmer.lga || 'N/A'}</span>
                    </div>

                    {/* Cooperative status */}
                    <div className="px-4 py-[14px] flex items-center justify-left">
                      <div className="bg-white border border-[#efeff3] rounded-[40px] px-2 py-[2px] flex items-center gap-1">
                        <img
                          src={isLinked ? Linked_Icon : Unlink_Icon}
                          alt={isLinked ? 'Linked' : 'Not linked'}
                          className="w-[15px] h-[15px]"
                        />
                        <span className="text-[#6a6a6a] text-[13px]">
                          {isLinked ? 'Linked' : 'Not linked'}
                        </span>

                      </div>
                    </div>

                    {/* Mapping status */}
                    <div className="px-4 py-[13px] flex items-center justify-left">
                     
                      
                        <span className={`text-[#6a6a6a] text-[13px] px-[12px] py-[2px] rounded-full ${isMapped ? 'text-[#2672DC] bg-[#E9F1FC] ' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                          {isMapped ? 'Mapped' : 'Unmapped'}
                        </span>
              
                    </div>

                    {/* Date added */}
                    <div className="px-4 py-[14px] text-left">
                      <span className="text-[#686868] text-[13px]">
                        {farmer.dateAdded ? formatDate(farmer.dateAdded) : 'N/A'}
                      </span>
                    </div>

                    {/* Action */}
                    <div className="px-4 py-[13px] flex items-center justify-left relative">
                      <button
                        onClick={() => toggleDropdown(index)}
                        className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3] transition-colors"
                      >
                        <MoreHorizontal className="w-[14px] h-[14px] text-[#686868]" />
                      </button>

                      {dropdownIndex === index && (
                        <div
                          ref={dropdownRef}
                          className="absolute right-4 top-12 z-20  bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg overflow-hidden"
                        >
                          <button className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]">
                            <Link to={`/agent/farmers/view-farmer/${farmer.farmerUserId}`}>View Farmer</Link>
                          </button>
                          <button className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]">
                            View Farm
                          </button>
                          {!isLinked && (
                            <button className="w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]">
                              Assign to Cooperative
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farmers found
              </div>
            )}
          </div>
        </div>
      )}

      {/* Farms Tab Content*/}
      {activeTab === 'Farms' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-8 text-center text-[#686868] text-[13px]">
          Farms content coming soon
        </div>
      )}

      {/* Pagination */}
      {activeTab === 'Farmers' && farmers.length > 0 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => handlePageChange(pageNumber - 1)}
            disabled={pageNumber === 1}
            className={`px-3 py-[10px] rounded-[12px] border border-[#e8e8e8] text-[13px] ${pageNumber === 1
                ? 'bg-[#f7f7f7] text-[#989898] cursor-not-allowed'
                : 'bg-white text-[#989898] hover:bg-[#f1f1f3]'
              }`}
          >
            Prev
          </button>

          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const page = i + 1;
            const isActive = page === pageNumber;
            return (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`w-9 h-[36px] rounded-[12px] text-[13px] ${isActive
                    ? 'bg-[#059669] text-white shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)]'
                    : 'bg-white text-[#989898] hover:bg-[#f1f1f3]'
                  }`}
              >
                {page}
              </button>
            );
          })}

          <button
            onClick={() => handlePageChange(pageNumber + 1)}
            disabled={pageNumber >= totalPages}
            className={`px-3 py-[10px] rounded-[12px] text-[13px] ${pageNumber >= totalPages
                ? 'bg-[#f7f7f7] text-[#989898] cursor-not-allowed'
                : 'bg-[#059669] text-white hover:bg-[#047857]'
              }`}
          >
            Next
          </button>
        </div>
      )}

      {/* Add Farmer Drawer */}
      <AddFarmerDrawer isOpen={isDrawerOpen} onClose={handleDrawerClose} />
    </div>
  );
};

export default FarmersList;
