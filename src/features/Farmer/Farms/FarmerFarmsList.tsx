/* eslint-disable no-nested-ternary */
import { ChevronDown, MapPin, MoreHorizontal, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import { Farm_Green_Icon, Farms_Icon } from '@/assets/images';
import AddFarmDrawer from '@/components/farm/AddFarmDrawer';
import { farmerApis } from '@/services/farmer';
import type { FarmListItem } from '@/services/farmer/type';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';

export type FarmStatusTab = 'all' | 'completed' | 'in_capture' | 'unmapped';

export type FarmDateFilterPreset = 'all' | '7d' | '30d' | '90d' | 'year';

function parseFarmDateAdded(dateAdded: string | undefined): Date | null {
  if (!dateAdded?.trim()) return null;
  const d = new Date(dateAdded);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDateFilterStart(preset: FarmDateFilterPreset): Date | null {
  if (preset === 'all') return null;
  const now = new Date();
  const start = new Date(now);
  switch (preset) {
    case '7d':
      start.setDate(start.getDate() - 7);
      break;
    case '30d':
      start.setDate(start.getDate() - 30);
      break;
    case '90d':
      start.setDate(start.getDate() - 90);
      break;
    case 'year':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      break;
    default:
      return null;
  }
  return start;
}

function farmMatchesDatePreset(farm: FarmListItem, preset: FarmDateFilterPreset): boolean {
  if (preset === 'all') return true;
  const added = parseFarmDateAdded(farm.dateAdded);
  if (!added) return false;
  const start = getDateFilterStart(preset);
  if (!start) return true;
  return added >= start && added <= new Date();
}

const DATE_FILTER_OPTIONS: { value: FarmDateFilterPreset; label: string }[] = [
  { value: 'all', label: 'All dates' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'year', label: 'This year' },
];

// Helper function to normalize farm status
// get the actually statues from backend later....
function normalizeStatus(mappingStatus: string | undefined): FarmStatusTab {
  const s = (mappingStatus ?? '').toLowerCase();
  if (s === 'completed' || s === 'mapped') return 'completed';
  if (s === 'started' || s === 'in progress' || s === 'in capture') return 'in_capture';
  return 'unmapped';
}

function statusDisplayLabel(tab: FarmStatusTab): string {
  switch (tab) {
    case 'completed': return 'Completed';
    case 'in_capture': return 'In Capture';
    case 'unmapped': return 'Unmapped';
    default: return 'All';
  }
}

function statusBadgeClass(tab: FarmStatusTab): string {
  switch (tab) {
    case 'completed': return 'bg-[#E8F6ED] text-[#16A34A]';
    case 'in_capture': return 'bg-[#FEF5E7] text-[#F59E0B]';
    case 'unmapped': return 'bg-[#E9E9E9] text-[#686868]';
    default: return 'bg-[#E8F6ED] text-[#16A34A]';
  }
}

const FarmerFarmsList = () => {
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<FarmStatusTab>('all');
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [menuIndex, setMenuIndex] = useState<number | null>(null);
  const [dateFilter, setDateFilter] = useState<FarmDateFilterPreset>('all');
  const menuRef = useRef<HTMLDivElement | null>(null);

  const fetchFarms = useCallback(async () => {
    if (!businessCode || !user?.id) {
      setFarms([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const response = await farmerApis.getFarmerFarms({ businessCode });
      const raw = (response as { data?: unknown }).data ?? response;

      let list: FarmListItem[] = [];
      if (Array.isArray(raw)) {
        list = raw as FarmListItem[];
      } else if (raw && Array.isArray((raw as { farms?: FarmListItem[] }).farms)) {
        list = (raw as { farms: FarmListItem[] }).farms;
      }

      setFarms(list);
    } catch (error) {
      console.error('Error fetching farms:', error);
      toast.error('Failed to load farms');
      setFarms([]);
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, user?.id]);

  useEffect(() => {
    void fetchFarms();
  }, [fetchFarms]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuIndex(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const normalizedFarms = farms.map((f) => ({ ...f, statusKey: normalizeStatus(f.mappingStatus) } as FarmListItem & { statusKey: FarmStatusTab }));
  const completedCount = normalizedFarms.filter((f) => f.statusKey === 'completed').length;
  const inCaptureCount = normalizedFarms.filter((f) => f.statusKey === 'in_capture').length;
  const unmappedCount = normalizedFarms.filter((f) => f.statusKey === 'unmapped').length;

  const filteredByTab =
    activeTab === 'all'
      ? normalizedFarms
      : normalizedFarms.filter((f) => f.statusKey === activeTab);

  const filteredBySearch = searchTerm.trim()
    ? filteredByTab.filter((f) => {
      const name = (f.farmName ?? '').toLowerCase();
      const loc = (
        f.farmLocation ??
        [f.farmState, f.farmLga].filter(Boolean).join(', ')
      ).toLowerCase();
      const term = searchTerm.toLowerCase().trim();
      return name.includes(term) || loc.includes(term);
    })
    : filteredByTab;

  const filteredByDate = filteredBySearch.filter((f) => farmMatchesDatePreset(f, dateFilter));

  const tabs: { key: FarmStatusTab; count: number }[] = [
    { key: 'all', count: farms.length },
    { key: 'completed', count: completedCount },
    { key: 'in_capture', count: inCaptureCount },
    { key: 'unmapped', count: unmappedCount },
  ];

  return (
    <div className="w-full p-4 lg:p-6">
      <div className="mb-6">
        <h1 className="text-[#1e1e1e] text-[20px] font-semibold">My Farms</h1>
        <p className="text-[#686868] text-[13px] mt-1">View and manage all your registered farms in one place.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e4e4e6]">
          {tabs.map(({ key, count }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2 text-[13px] font-medium border-b-2 transition-colors ${activeTab === key
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#686868] hover:text-[#1e1e1e]'
                }`}
            >
              {statusDisplayLabel(key)} ({count})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-[140px]">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as FarmDateFilterPreset)}
              className="w-full bg-white border border-[#e4e4e6] rounded-[12px] pl-3 pr-8 py-2 text-[13px] text-[#686868] appearance-none cursor-pointer"
              aria-label="Filter farms by date added"
            >
              {DATE_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#686868] pointer-events-none" />
          </div>
          <button
            type="button"
            onClick={() => setAddDrawerOpen(true)}
            className="flex items-center gap-2 bg-[#059669] text-white rounded-[16px] px-4 py-3 text-[14px] font-medium hover:bg-[#047857] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add farm
          </button>
        </div>
      </div>

      <div className="mb-4">
        <div className="relative max-w-[252px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
          <input
            type="text"
            placeholder="Search by name or location"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-[#e4e4e6] rounded-[12px] pl-9 pr-3 py-2 text-[13px] text-[#1e1e1e] placeholder:text-[#b9b9b9] outline-none focus:ring-2 focus:ring-[#059669]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#059669]" />
        </div>
      ) : filteredByDate.length === 0 ? (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-8 text-center text-[#686868] text-[13px]">
          {farms.length === 0
            ? 'No farms yet. Add a farm to get started.'
            : `No farms match your filters.${searchTerm.trim() ? ` Try adjusting search "${searchTerm.trim()}".` : ''}${dateFilter !== 'all' ? ' Try a different date range.' : ''}`}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredByDate.map((farm, index) => {
            const farmId = farm.farmId != null && farm.farmId !== ''
              ? String(farm.farmId)
              : `farm-${index}`;
            const statusKey = farm.statusKey ?? normalizeStatus(farm.mappingStatus);
            const locationText = farm.farmLocation
              ? farm.farmLocation
              : (() => {
                const joined = [farm.farmState, farm.farmLga].filter(Boolean).join(', ');
                return joined || 'N/A';
              })();
            const isMenuOpen = menuIndex === index;
            return (
              <div
                key={farmId}
                className="bg-white border border-[#e4e4e6] rounded-[16px] flex flex-col"
              >
                <div className="flex items-start justify-between gap-2 p-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className=" flex items-center justify-center shrink-0">
                      <img src={Farm_Green_Icon} alt="" className="" />
                    </div>

                  </div>
                  <span className={`shrink-0 text-[12px] px-2 py-1 rounded-full ${statusBadgeClass(statusKey)}`}>
                    {statusDisplayLabel(statusKey)}
                  </span>
                </div>
                <div className="min-w-0 px-4 pb-4">
                  <p className="text-[#1e1e1e] text-[14px] font-medium truncate">{farm.farmName ?? 'Unnamed Farm'}</p>
                  <p className="text-[#686868] text-[12px] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{locationText}</span>
                  </p>
                </div>
                <div className="mt-auto flex items-center gap-2 p-4 border-t border-[#efeff3]">
                  <Link
                    to={`/farmer/farms/${farmId}`}
                    className="flex-1 text-center px-4 py-3 border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                  >
                    View details
                  </Link>
                  <div className="relative" ref={isMenuOpen ? menuRef : null}>
                    <button
                      type="button"
                      onClick={() => setMenuIndex(isMenuOpen ? null : index)}
                      className="px-4 py-3 border border-[#e4e4e6] rounded-[16px] hover:bg-[#f1f1f3] transition-colors"
                      aria-label="More actions"
                    >
                      <MoreHorizontal className="w-4 h-4 text-[#686868]" />
                    </button>
                    {isMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-[#e4e4e6] rounded-[16px] shadow-lg overflow-hidden min-w-[120px]">
                        <Link
                          to={`/farmer/farms/${farmId}`}
                          className="block w-full text-left px-4 py-2 text-[13px] text-[#686868] hover:bg-[#f1f1f3]"
                          onClick={() => setMenuIndex(null)}
                        >
                          View details
                        </Link>
                        <button
                          type="button"
                          className="block w-full text-left px-4 py-2 text-[13px] text-[#686868] hover:bg-[#f1f1f3]"
                          onClick={() => {
                            setMenuIndex(null);
                            toast('Edit flow can be added here');
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="block w-full text-left px-4 py-2 text-[13px] text-[#FF0000] hover:bg-[#fef2f2]"
                          onClick={() => {
                            setMenuIndex(null);
                            if (window.confirm('Are you sure you want to delete this farm?')) {
                              toast.error('Delete not implemented yet');
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddFarmDrawer
        isOpen={addDrawerOpen}
        onClose={() => setAddDrawerOpen(false)}
        farmerId={user?.id ?? null}
        userTypeProp={UserType.FARMER}
        businessCode={businessCode ?? import.meta.env.VITE_BSCD ?? ''}
        onSuccess={() => {
          setAddDrawerOpen(false);
          void fetchFarms();
          toast.success('Farm added successfully');
        }}
      />
    </div>
  );
};

export default FarmerFarmsList;
