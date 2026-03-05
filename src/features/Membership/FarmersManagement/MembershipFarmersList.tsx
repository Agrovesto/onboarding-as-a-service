/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import { ChevronDown, Filter, MoreHorizontal, Search, Eye } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Plus_Icon } from '@/assets/images';
import AddFarmDrawer from '@/components/farm/AddFarmDrawer';
import AddFarmerDrawer from '@/components/farmer/AddFarmerDrawer';
import BulkUploadModal from '@/components/membership/BulkUploadModal';
import { useAppSelector } from '@/hooks';
import { getMembershipFarmers } from '@/services/agent';
import { Farmers } from '@/services/agent/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

interface MembershipFarmerRow {
  id: number;
  farmerUserId: string;
  fullName: string;
  state: string;
  lga: string;
  mappingStatus: string;
  dateAdded: string;
}

const MembershipFarmersList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const businessCode = useAppSelector(selectBusinessCode);
  const user = useAppSelector(selectUser);
  const [farmers, setFarmers] = useState<MembershipFarmerRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Farmers' | 'Farms'>(
    (location.state as { activeTab?: 'Farmers' | 'Farms' } | null)?.activeTab ?? 'Farmers'
  );
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [dropdownIndex, setDropdownIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isAddFarmDrawerOpen, setIsAddFarmDrawerOpen] = useState(false);

  const getFarmers = useCallback(async () => {
    if (!businessCode) return;
    setIsLoading(true);
    try {
      const response = await getMembershipFarmers({
        businessCode,
        pageNumber,
        pageSize,
      });
      const list = Array.isArray(response.data) ? response.data : [];
      const total = response.totalPages ?? 1;
      setTotalPages(total);

      const rows: MembershipFarmerRow[] = list.map((f) => ({
        id: f.id,
        farmerUserId: f.farmerUserId ?? '',
        fullName: f.fullName ?? 'N/A',
        state: f.state ?? 'N/A',
        lga: f.lga ?? 'N/A',
        mappingStatus: f.mappingStatus ?? f.level ?? 'N/A',
        dateAdded: f.dateAdded ?? '',
      }));
      setFarmers(rows);
    } catch (error) {
      console.error('Error fetching membership farmers:', error);
      setFarmers([]);
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, pageNumber, pageSize]);

  useEffect(() => {
    if (activeTab === 'Farmers') {
      void getFarmers();
    }
  }, [activeTab, getFarmers]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownIndex(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredFarmers = search.trim()
    ? farmers.filter(
      (f) =>
        f.fullName.toLowerCase().includes(search.toLowerCase()) ||
        f.farmerUserId.toLowerCase().includes(search.toLowerCase()) ||
        f.state.toLowerCase().includes(search.toLowerCase()) ||
        f.lga.toLowerCase().includes(search.toLowerCase())
    )
    : farmers;

  const displayFarmers = search.trim() ? filteredFarmers : farmers;
  const paginatedFarmers = search.trim()
    ? displayFarmers.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
    : displayFarmers;
  const effectiveTotalPages = search.trim()
    ? Math.max(1, Math.ceil(displayFarmers.length / pageSize))
    : totalPages;

  const formatDate = (dateString: string) => (dateString ? moment(dateString).format('DD MMM YYYY') : 'N/A');
  const getSerialNumber = (index: number) => (pageNumber - 1) * pageSize + index + 1;

  const farmersForAddFarm: Farmers[] = farmers.map((f) => ({
    id: f.id,
    farmerUserId: f.farmerUserId,
    fullName: f.fullName,
    state: f.state,
    lga: f.lga,
    cooperativeStatus: 'Linked',
    mappingStatus: f.mappingStatus,
    dateAdded: f.dateAdded,
    totalLinkedFarmers: 0,
    totalMappedFarms: 0,
    totalFarms: 0,
    totalFarmSizeHectares: 0,
  }));

  return (
    <div className="w-full">
      <div className="border-b border-[#e4e4e6] mb-4 px-4">
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('Farmers')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farmers' ? 'text-[#059669] border-b-2 border-[#059669]' : 'text-[#989898]'}`}
          >
            Farmers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('Farms')}
            className={`px-4 py-2 text-[16px] leading-[21.12px] font-medium transition-colors ${activeTab === 'Farms' ? 'text-[#059669] border-b-2 border-[#059669]' : 'text-[#989898]'}`}
          >
            Farms
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-0 justify-between mb-4">
        <p className="text-[#686868] text-[16px] leading-[21.12px] font-medium text-left">
          {activeTab === 'Farmers' ? 'Manage all farmers that are linked to you' : 'Manage all farms linked to your membership'}
        </p>
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 w-full sm:w-[60%] justify-between lg:mb-0">
          {activeTab === 'Farmers' && (
            <>
              <div className="relative w-full">
                <div className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                  <div className="flex flex-1 items-center gap-2">
                    <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                    <input
                      type="text"
                      placeholder="Search"
                      className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center w-full gap-2">
                <button
                  type="button"
                  className="bg-white px-[16px] py-[10px] w-full border justify-center border-[#e5e5e5] rounded-[16px] flex items-center gap-2 hover:bg-[#f1f1f3] transition-colors"
                >
                  <Filter className="w-4 h-4 text-[#686868]" />
                  <span className="text-[#686868] text-[14px] font-medium">Filter</span>
                  <ChevronDown className="w-4 h-4 text-[#686868]" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkUploadOpen(true)}
                  className="bg-white px-[16px] py-[10px] w-full border border-[#e4e4e6] rounded-[16px] flex items-center gap-2 hover:bg-[#f1f1f3]"
                >
                  <span className="text-[#686868] text-[14px] font-medium">Bulk upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="bg-[#059669] justify-center px-[16px] py-[10px] w-full border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] flex items-center gap-2 hover:bg-[#047857]"
                >
                  <img src={Plus_Icon} alt="Plus" className="w-4 h-4" />
                  <span className="text-white text-[14px] font-medium">Add farmer</span>
                </button>
              </div>
            </>
          )}
          {activeTab === 'Farms' && (
            <div className="relative w-full">
              <button className="w-full bg-white border border-[#e4e4e6] rounded-[12px] px-[16px] py-[12px] shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] flex items-center gap-[26px]">
                <div className="flex flex-1 items-center gap-2">
                  <Search className="w-[14px] h-[14px] text-[#b9b9b9]" />
                  <input type="text" placeholder="Search" className="text-[13px] text-[#b9b9b9] font-regular w-full outline-none" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'Farmers' && (
        <div className="bg-white overflow-hidden px-4">
          <div className="hidden lg:block">
            <div className="bg-[#fafafa] border rounded-[12px] border-[#e4e4e6] grid grid-cols-8 items-center">
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">S/n</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Farmer ID</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Full name</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">State</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">LGA</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Mapping status</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Date added</span></div>
              <div className="px-4 py-[10px] text-left"><span className="text-[#686868] text-[13px]">Action</span></div>
            </div>
            <div className="divide-y divide-[#efeff3]">
              {isLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
                </div>
              )}
              {!isLoading && paginatedFarmers.length > 0 && paginatedFarmers.map((farmer, index) => (
                <div key={farmer.farmerUserId || index} className="grid grid-cols-8 items-center hover:bg-[#fafafa]">
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{getSerialNumber(index)}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px] break-words">{farmer.farmerUserId || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.fullName || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.state || 'N/A'}</div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{farmer.lga || 'N/A'}</div>
                  <div className="px-4 py-[13px]">
                    <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${farmer.mappingStatus === 'Mapped' ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                      {farmer.mappingStatus || 'N/A'}
                    </span>
                  </div>
                  <div className="px-4 py-[14px] text-left text-[#686868] text-[13px]">{formatDate(farmer.dateAdded)}</div>
                  <div className="px-4 py-[13px] relative" ref={dropdownIndex === index ? dropdownRef : null}>
                    <button
                      type="button"
                      onClick={() => setDropdownIndex(dropdownIndex === index ? null : index)}
                      className="bg-white border border-[#e8e8e8] rounded-[12px] px-3 py-[10px] hover:bg-[#f1f1f3]"
                    >
                      <MoreHorizontal className="w-[14px] h-[14px] text-[#686868]" />
                    </button>
                    {dropdownIndex === index && (
                      <div className="absolute right-4 top-12 z-20 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } });
                            setDropdownIndex(null);
                          }}
                          className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                        >
                          View Farmer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'farms' } });
                            setDropdownIndex(null);
                          }}
                          className="block w-full text-left px-4 py-2 hover:bg-[#f1f1f3] text-[#686868] text-[13px]"
                        >
                          View Farm
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {!isLoading && paginatedFarmers.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">No farmers found</div>
              )}
            </div>
          </div>

          <div className="lg:hidden space-y-4 p-4">
            {isLoading && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                Loading...
              </div>
            )}
            {!isLoading && paginatedFarmers.length > 0 && (
              <>
                {paginatedFarmers.map((farmer, index) => (
                  <div
                    key={farmer.farmerUserId || index}
                    className="bg-white border border-[#e4e4e6] rounded-[12px] p-4"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[#686868] text-[14px] font-medium">
                        #{getSerialNumber(index)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigate(`/membership/farmers/view-farmer/${farmer.farmerUserId}?Id=${farmer.id}`, { state: { activeTab: 'overview' } });
                        }}
                        className="bg-[#ffffff] rounded-[8px] px-[12px] py-[10px] border border-[#e4e4e6] transition-colors"
                      >
                        <Eye className="w-4 h-4 text-[#7A7A7A]" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Farmer ID:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.farmerUserId || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Full name:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.fullName || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">State:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.state || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">LGA:</span>
                        <span className="text-[#686868] text-[13px] font-medium">{farmer.lga || 'N/A'}</span>
                      </div>

                      <div className="flex items-center justify-between border-b border-[#efeff3] pb-2">
                        <span className="text-[#686868] text-[13px] font-regular">Mapping status:</span>
                        <span className={`text-[13px] px-[12px] py-[2px] rounded-full ${farmer.mappingStatus === 'Mapped' ? 'text-[#2672DC] bg-[#E9F1FC]' : 'text-[#6A6A6A] bg-[#E9E9E9]'}`}>
                          {farmer.mappingStatus || 'N/A'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#686868] text-[13px] font-regular">Date added:</span>
                        <span className="text-[#686868] text-[13px] font-medium">
                          {formatDate(farmer.dateAdded)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {!isLoading && paginatedFarmers.length === 0 && (
              <div className="p-8 text-center text-[#686868] text-[13px]">
                No farmers found
              </div>
            )}
          </div>

          {effectiveTotalPages > 1 && (
            <div className="flex items-center justify-center gap-2 my-8">
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber === 1}
                className="px-3 py-[10px] rounded-[12px] border border-[#e8e8e8] text-[13px] disabled:opacity-50"
              >
                Prev
              </button>
              <span className="text-[13px] text-[#686868]">
                Page {pageNumber} of {effectiveTotalPages}
              </span>
              <button
                type="button"
                onClick={() => setPageNumber((p) => Math.min(effectiveTotalPages, p + 1))}
                disabled={pageNumber >= effectiveTotalPages}
                className="px-3 py-[10px] rounded-[12px] border border-[#e8e8e8] text-[13px] disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'Farms' && (
        <div className="bg-white overflow-hidden px-4 p-8">
          {/* <p className="text-[#686868] text-[14px] mb-4">
            View farms from each farmer&apos;s detail page, or add a farm for a farmer below.
          </p>
          <button
            type="button"
            onClick={() => setIsAddFarmDrawerOpen(true)}
            className="bg-[#059669] justify-center px-[16px] py-[10px] border border-white rounded-[16px] shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] flex items-center gap-2 hover:bg-[#047857] text-white text-[14px] font-medium"
          >
            <img src={Plus_Icon} alt="Plus" className="w-4 h-4" />
            Add farm
          </button> */}
        </div>
      )}

      <AddFarmerDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          void getFarmers();
        }}
        membershipId={user?.id}
      />

      {businessCode && (
        <BulkUploadModal
          isOpen={isBulkUploadOpen}
          onClose={() => setIsBulkUploadOpen(false)}
          onSuccess={() => void getFarmers()}
          businessCode={businessCode}
          useMembershipEndpoint
        />
      )}

      {businessCode && (
        <AddFarmDrawer
          isOpen={isAddFarmDrawerOpen}
          onClose={() => setIsAddFarmDrawerOpen(false)}
          businessCode={businessCode}
          farmers={farmersForAddFarm}
          onSuccess={() => setIsAddFarmDrawerOpen(false)}
        />
      )}
    </div>
  );
};

export default MembershipFarmersList;
