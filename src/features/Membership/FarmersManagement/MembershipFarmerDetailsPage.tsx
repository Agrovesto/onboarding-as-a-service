import { Eye } from 'lucide-react';
import moment from 'moment';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useParams } from 'react-router-dom';

import { Pencil_Icon, User_sharing_Icon } from '@/assets/images';
import EditLocationModal from '@/components/farmer/EditLocationModal';
import EditPersonalInformationModal from '@/components/farmer/EditPersonalInformationModal';
import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import {
  Next_Due_Payment_Amount,
  Outstanding_Input_Debt,
  Total_Wallet_Balance,
} from '@/components/iconSvgs';
import { updateFarmerProfile } from '@/services/agent';
import { FarmListItem } from '@/services/agent/type';
import type { MembershipWalletViewData } from '@/services/membership/type';
import { FarmerProfileDto } from '@/services/shared/type';

type MembershipFarmerTab = 'overview' | 'farms' | 'wallet' | 'activity';

const isMembershipFarmerTab = (value: unknown): value is MembershipFarmerTab =>
  value === 'overview' ||
  value === 'farms' ||
  value === 'wallet' ||
  value === 'activity';

const tabLabel = (tab: MembershipFarmerTab): string => {
  if (tab === 'wallet') return 'Wallet';
  if (tab === 'activity') return 'Activity Logs';
  return tab[0].toUpperCase() + tab.slice(1);
};

type WalletSubTab = 'obligations' | 'transactions';

const formatNaira = (amount: number): string =>
  `₦${amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

export interface MembershipFarmerDetailsPageProps {
  basePath: string;
  farmerData: FarmerProfileDto | null;
  farms: FarmListItem[];
  isLoading: boolean;
  walletData?: MembershipWalletViewData | null;
  isWalletLoading?: boolean;
  pageTitle: string;
  membershipSectionTitle: string;
  allowFarmerProfileEdits?: boolean;
  businessCode?: string | null;
  onFarmerUpdated?: () => void | Promise<void>;
}

const formatDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('DD MMM YYYY');
};

const formatWalletTxDate = (rawDate: unknown, pattern: string): string => {
  if (typeof rawDate !== 'string') return '—';
  const m = moment(rawDate);
  if (m.isValid()) return m.format(pattern);
  return rawDate;
};

const formatWalletTxDescription = (row: Record<string, unknown>): string => {
  const raw = row.description ?? row.narration ?? row.remarks;
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return '—';
};

const formatWalletTxAmount = (rawAmt: unknown): string => {
  if (typeof rawAmt === 'number' && Number.isFinite(rawAmt)) return formatNaira(rawAmt);
  if (typeof rawAmt === 'string') return rawAmt;
  return '—';
};

const readMembershipFarmerTabFromLocationState = (state: unknown): MembershipFarmerTab | undefined => {
  if (!state || typeof state !== 'object') return undefined;
  const tab = 'activeTab' in state ? (state as { activeTab?: unknown }).activeTab : undefined;
  return isMembershipFarmerTab(tab) ? tab : undefined;
};

const MembershipFarmerDetailsPage = ({
  basePath,
  farmerData,
  farms,
  isLoading,
  walletData,
  isWalletLoading = false,
  pageTitle,
  membershipSectionTitle,
  allowFarmerProfileEdits = false,
  businessCode = null,
  onFarmerUpdated,
}: MembershipFarmerDetailsPageProps) => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const routerLocation = useLocation() as unknown as { state: unknown };
  const [isUploadImageModalOpen, setIsUploadImageModalOpen] = useState<boolean>(false);
  const [isEditLocationModalOpen, setIsEditLocationModalOpen] = useState<boolean>(false);
  const [isEditPersonalInfoModalOpen, setIsEditPersonalInfoModalOpen] = useState<boolean>(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState<boolean>(false);
  const [isUpdatingPersonalInfo, setIsUpdatingPersonalInfo] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<MembershipFarmerTab>(() => {
    return readMembershipFarmerTabFromLocationState(routerLocation.state) ?? 'overview';
  });
  const [walletSubTab, setWalletSubTab] = useState<WalletSubTab>('obligations');

  const walletDisplay = useMemo(() => {
    if (!walletData) return null;
    const obligations = walletData.inputObligations ?? [];
    let nextDueBadge: string | null = null;
    if (
      walletData.nextRepaymentDueInDays != null &&
      !Number.isNaN(walletData.nextRepaymentDueInDays)
    ) {
      const d = walletData.nextRepaymentDueInDays;
      if (d < 0) {
        nextDueBadge = 'Overdue';
      } else if (d === 0) {
        nextDueBadge = 'Due today';
      } else if (d === 1) {
        nextDueBadge = 'In 1 day';
      } else {
        nextDueBadge = `In ${d} days`;
      }
    } else if (walletData.nextDuePaymentDate) {
      const m = moment(walletData.nextDuePaymentDate);
      nextDueBadge = m.isValid() ? m.format('DD MMM YYYY') : walletData.nextDuePaymentDate;
    }
    return {
      totalBalance: walletData.accountBalance ?? 0,
      outstandingDebt: walletData.outstandingInputDebt ?? 0,
      nextRepayment: walletData.nextRepaymentAmount ?? 0,
      nextDueBadge,
      obligations,
      walletProvider: walletData.walletProvider,
      transactions: walletData.transactions ?? [],
    };
  }, [walletData]);

  const initials = useMemo(() => {
    const name = farmerData?.personalInformation.name ?? '';
    return (
      name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'U'
    );
  }, [farmerData?.personalInformation.name]);

  if (isLoading) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-4">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
          </div>
        </div>
      </div>
    );
  }

  if (!farmerData) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="flex items-center justify-center py-12">
            <div className="text-[#686868] text-[13px]">Farmer not found</div>
          </div>
        </div>
      </div>
    );
  }

  const personalInfo = farmerData.personalInformation;
  const locationInfo = farmerData.location;
  const canEditProfile = Boolean(allowFarmerProfileEdits && businessCode && farmerUserId);

  const handleUpdateLocation = async (locationData: {
    state: string;
    lga: string;
    ward: string;
  }): Promise<void> => {
    if (!businessCode || !farmerUserId) {
      toast.error('Missing information to update location.');
      return;
    }
    setIsUpdatingLocation(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerUserId,
        payload: {
          state: locationData.state,
          lga: locationData.lga,
          ward: locationData.ward,
          location: locationData.ward,
        },
      });
      toast.success('Farmer location updated successfully');
      setIsEditLocationModalOpen(false);
      if (onFarmerUpdated) {
        await onFarmerUpdated();
      }
    } catch (error: unknown) {
      console.error('updateFarmerProfile location failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Failed to update farmer location.');
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  const handleUpdatePersonalInfo = async (info: {
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string | null;
    bvn: string | null;
    nin: string | null;
  }): Promise<void> => {
    if (!businessCode || !farmerUserId) {
      toast.error('Missing information to update personal details.');
      return;
    }
    setIsUpdatingPersonalInfo(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerUserId,
        payload: {
          name: info.name,
          gender: info.gender,
          dateOfBirth: info.dateOfBirth,
          phoneNumber: info.phoneNumber,
          email: info.email,
          bvn: info.bvn,
          nin: info.nin,
        },
      });
      toast.success('Personal information updated successfully');
      setIsEditPersonalInfoModalOpen(false);
      if (onFarmerUpdated) {
        await onFarmerUpdated();
      }
    } catch (error: unknown) {
      console.error('updateFarmerProfile personal info failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Failed to update personal information.');
    } finally {
      setIsUpdatingPersonalInfo(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-4 border-b border-[#e4e4e6] p-4">
        <div className="flex items-center gap-2 text-[16px]">
          <Link to={`${basePath}/farmers`} className="text-[#686868] hover:text-[#059669]">
            {pageTitle}
          </Link>
          <span className="text-[#686868] font-medium">&gt;</span>
          <span className="text-[#059669] font-medium">{personalInfo.name}</span>
        </div>
      </div>

      <div className="mb-6 border-b border-[#e4e4e6] px-4">
        <div className="flex flex-wrap gap-1">
          {(['overview', 'farms', 'wallet', 'activity'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === tab
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#989898]'
                }`}
            >
              {tabLabel(tab)}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 p-4 lg:mb-0 mb-20">
          <div className="bg-[#F8F8F8] border border-[#e4e4e6] rounded-[16px] p-6">
            <div className="flex flex-col gap-4 lg:flex-row items-center justify-between pb-4">
              <div className="flex items-center gap-6">
                {personalInfo.farmerImage ? (
                  <img
                    src={personalInfo.farmerImage}
                    alt={personalInfo.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-white"
                  />
                ) : (
                  <div className="h-24 rounded-full w-24 bg-white flex items-center justify-center border-2 border-white">
                    <span className="text-[#686868] text-[32px] font-medium">{initials}</span>
                  </div>
                )}
                <div>
                  <p className="text-[#686868] text-[13px] mb-1">{personalInfo.userId || 'N/A'}</p>
                  <h2 className="text-[#1e1e1e] text-[20px] font-semibold mb-3">{personalInfo.name}</h2>
                </div>
              </div>
              {canEditProfile ? (
                <button
                  type="button"
                  onClick={() => setIsUploadImageModalOpen(true)}
                  className="flex lg:w-auto w-full items-center justify-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                >
                  <img src={User_sharing_Icon} alt="user sharing" />
                  Upload live image
                </button>
              ) : (
                <div className="flex items-start gap-[7px] flex-col">
                  <p className="text-[#686868] text-[13px]">Date Registered</p>
                  <p className="text-[#1e1e1e] text-[13px] font-medium">{formatDate(personalInfo.dateRegistered)}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between lg:max-w-[620px] w-full gap-4">
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Status</p>
                <div className={`${personalInfo.isActive ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#fee2e2] text-[#dc2626]'} px-3 py-1 rounded-full text-[13px] font-medium`}>
                  {personalInfo.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Level</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">{personalInfo.farmerLevel || 'N/A'}</p>
              </div>
              {canEditProfile && (
                <div className="flex items-start gap-[7px] flex-col">
                  <p className="text-[#686868] text-[13px]">Date Registered</p>
                  <p className="text-[#1e1e1e] text-[13px] font-medium">{formatDate(personalInfo.dateRegistered)}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div
              className={`rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6] ${canEditProfile ? 'flex items-center justify-between' : ''
                }`}
            >
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Personal Information</h3>
              {canEditProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditPersonalInfoModalOpen(true)}
                  className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                >
                  <img src={Pencil_Icon} alt="edit personal information" />
                  Edit details
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Gender</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Date of Birth</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(personalInfo.dateOfBirth)}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Phone Number</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.phoneNumber || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Email Address</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.email ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">BVN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.bvn ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">NIN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.nin ?? 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div
              className={`rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6] ${canEditProfile ? 'flex items-center justify-between' : ''
                }`}
            >
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Location Details</h3>
              {canEditProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditLocationModalOpen(true)}
                  className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
                >
                  <img src={Pencil_Icon} alt="edit location details" />
                  Edit details
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">State</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{locationInfo.state || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Local Government Area</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{locationInfo.lga || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Ward</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{locationInfo.ward || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Community / Location</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{locationInfo.location || 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">{membershipSectionTitle}</h3>
            </div>
            {farmerData.cooperativeInformation.length > 0 ? (
              <div className="space-y-4 p-6">
                {farmerData.cooperativeInformation.map((membership, index) => (
                  <div key={membership.id || index} className="border border-[#e4e4e6] rounded-[12px] p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[14px]">
                      <div>
                        <p className="text-[#686868]">Name</p>
                        <p className="text-[#1e1e1e] font-medium">{membership.name}</p>
                      </div>
                      <div>
                        <p className="text-[#686868]">Type</p>
                        <p className="text-[#1e1e1e] font-medium">{membership.membershipType ?? 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[#686868]">State</p>
                        <p className="text-[#1e1e1e] font-medium">{membership.state || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[#686868]">LGA</p>
                        <p className="text-[#1e1e1e] font-medium">{membership.lga || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-[#686868] text-[13px]">No linked records found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'farms' && (
        <div className="p-4 lg:mb-0 mb-20">
          <div className="bg-white overflow-hidden px-4">
            <div className="hidden lg:block">
              <div className="bg-[#fafafa] border-b border-[#e4e4e6] grid grid-cols-7 items-center rounded-[12px]">
                {['S/n', 'Farm ID', 'Land Size (ha)', 'Documents', 'Status', 'Date Added', 'Action'].map((label) => (
                  <div key={label} className="px-4 py-[10px] text-left">
                    <span className="text-[#686868] text-[13px] font-regular">{label}</span>
                  </div>
                ))}
              </div>
              <div className="divide-y divide-[#efeff3]">
                {farms.map((farm, index) => (
                  <div key={farm.farmId ?? index} className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors">
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{index + 1}</div>
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{farm.farmId ?? 'N/A'}</div>
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{farm.landSize ?? 'N/A'}</div>
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{farm.documentStatus ?? 'N/A'}</div>
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{farm.mappingStatus ?? 'N/A'}</div>
                    <div className="px-4 py-[14px] text-[#686868] text-[13px]">{formatDate(farm.dateAdded)}</div>
                    <div className="px-4 py-[14px]">
                      <Link
                        to={`${basePath}/farmers/view-farmer/${farmerUserId}/farm/${farm.farmId}/farmerId/${personalInfo.id}`}
                        className="inline-flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </Link>
                    </div>
                  </div>
                ))}
                {farms.length === 0 && (
                  <div className="p-8 text-center text-[#686868] text-[13px]">No farms found.</div>
                )}
              </div>
            </div>
            <div className="lg:hidden p-4 space-y-4">
              {farms.map((farm, index) => (
                <div key={farm.farmId ?? index} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[#686868] text-[14px] font-medium">#{index + 1}</span>
                    <Link
                      to={`${basePath}/farmers/view-farmer/${farmerUserId}/farm/${farm.farmId}/farmerId/${personalInfo.id}`}
                      className="flex items-center gap-2 px-3 py-2 border border-[#e4e4e6] rounded-[8px] text-[#686868] text-[13px] hover:bg-[#f1f1f3]"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </Link>
                  </div>
                  <div className="space-y-2 border-t border-[#efeff3] pt-3">
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Farm ID:</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.farmId ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Land Size (ha):</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.landSize ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-[#686868]">Status:</span>
                      <span className="text-[#1e1e1e] font-medium">{farm.mappingStatus ?? 'N/A'}</span>
                    </div>
                  </div>
                </div>
              ))}
              {farms.length === 0 && (
                <div className="p-8 text-center text-[#686868] text-[13px]">No farms found.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="p-4 lg:mb-0 mb-20">
          {isWalletLoading && (
            <div className="flex min-h-[200px] items-center justify-center rounded-[16px] border border-[#e4e4e6] bg-white">
              <div className="text-[#686868] text-[13px]">Loading wallet information...</div>
            </div>
          )}
          {!isWalletLoading && !walletData && (
            <div className="rounded-[16px] border border-[#e4e4e6] bg-white py-12 text-center">
              <p className="text-[#686868] text-[13px]">No wallet information available</p>
            </div>
          )}
          {!isWalletLoading && walletDisplay && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-start gap-3">
                    <Total_Wallet_Balance />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-[#686868]">Total Wallet Balance</p>
                      <p className="mt-1 text-[22px] font-semibold leading-tight text-[#1e1e1e]">
                        {formatNaira(walletDisplay.totalBalance)}
                      </p>
                    </div>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#9a9a9a]">
                    Available balance after deductions and repayments.
                  </p>
                </div>
                <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-start gap-3">
                    <Outstanding_Input_Debt />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-[#686868]">Outstanding Input Debt</p>
                      <p className="mt-1 text-[22px] font-semibold leading-tight text-[#1e1e1e]">
                        {formatNaira(walletDisplay.outstandingDebt)}
                      </p>
                    </div>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#9a9a9a]">
                    Outstanding balance for farm supplies
                  </p>
                </div>
                <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-start gap-3">
                    <Next_Due_Payment_Amount />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-[#686868]">Next Repayment Due</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="text-[22px] font-semibold leading-tight text-[#1e1e1e]">
                          {formatNaira(walletDisplay.nextRepayment)}
                        </p>
                        {walletDisplay.nextDueBadge != null && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${walletDisplay.nextDueBadge === 'Overdue'
                              ? 'bg-[#fee2e2] text-[#b91c1c]'
                              : 'bg-[#FFF4E6] text-[#C27803]'
                              }`}
                          >
                            {walletDisplay.nextDueBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#9a9a9a]">
                    Scheduled automatic deduction
                  </p>
                </div>
              </div>

              {walletDisplay.walletProvider ? (
                <p className="text-center text-[12px] text-[#9a9a9a]">
                  Wallet provider:{' '}
                  <span className="font-medium text-[#686868]">{walletDisplay.walletProvider}</span>
                </p>
              ) : null}

              <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5 shadow-sm lg:p-6">
                <div className="flex flex-wrap gap-1 border-b border-[#efeff3]">
                  <button
                    type="button"
                    onClick={() => setWalletSubTab('obligations')}
                    className={`px-4 py-3 text-[15px] font-medium transition-colors border-b-2 sm:px-5 ${walletSubTab === 'obligations'
                      ? 'border-[#059669] text-[#059669]'
                      : 'border-transparent text-[#989898]'
                      }`}
                  >
                    Input Obligations
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletSubTab('transactions')}
                    className={`px-4 py-3 text-[15px] font-medium transition-colors border-b-2 sm:px-5 ${walletSubTab === 'transactions'
                      ? 'border-[#059669] text-[#059669]'
                      : 'border-transparent text-[#989898]'
                      }`}
                  >
                    Transaction History
                  </button>
                </div>

                {walletSubTab === 'obligations' && (
                  <>
                    <p className="mt-4 text-[13px] text-[#686868]">
                      Breakdown of inputs received and repayment progress.
                    </p>
                    {walletDisplay.obligations.length === 0 && (
                      <div className="mt-6 rounded-[12px] border border-[#e4e4e6] bg-[#fafafa] py-10 text-center text-[13px] text-[#686868]">
                        No input obligations recorded.
                      </div>
                    )}
                    <div className="mt-4 hidden overflow-x-auto lg:block">
                      {walletDisplay.obligations.length > 0 && (
                      <div className="min-w-[880px] rounded-[12px] border border-[#e4e4e6] bg-[#fafafa]">
                        <div className="grid grid-cols-[48px_1fr_120px_120px_140px_200px] gap-0 border-b border-[#e4e4e6] px-4 py-3">
                          <span className="text-left text-[13px] text-[#686868]">S/n</span>
                          <span className="text-left text-[13px] text-[#686868]">Input name</span>
                          <span className="text-left text-[13px] text-[#686868]">Total Cost</span>
                          <span className="text-left text-[13px] text-[#686868]">Amount Paid</span>
                          <span className="text-left text-[13px] text-[#686868]">Remaining Balance</span>
                          <span className="text-left text-[13px] text-[#686868]">Repayment Progress</span>
                        </div>
                        <div className="divide-y divide-[#efeff3] bg-white">
                          {walletDisplay.obligations.map((row, index) => {
                            const pct = Math.min(100, Math.max(0, row.percentRepaid));
                            return (
                              <div
                                key={`obligation-${row.inputName}-${row.totalCost}-${row.amountPaid}`}
                                className="grid grid-cols-[48px_1fr_120px_120px_140px_200px] items-center px-4 py-3.5 text-[13px] transition-colors hover:bg-[#fafafa]"
                              >
                                <span className="text-[#686868]">{index + 1}</span>
                                <span className="font-medium text-[#1e1e1e]">{row.inputName}</span>
                                <span className="text-[#686868]">{formatNaira(row.totalCost)}</span>
                                <span className="text-[#686868]">{formatNaira(row.amountPaid)}</span>
                                <span className="text-[#686868]">{formatNaira(row.remainingBalance)}</span>
                                <div className="flex items-center gap-2 pr-1">
                                  <div className="h-2 min-w-0 flex-1 max-w-[120px] overflow-hidden rounded-full bg-[#efeff3]">
                                    <div
                                      className="h-full rounded-full bg-[#059669]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="shrink-0 whitespace-nowrap text-[12px] text-[#686868]">
                                    {pct}% repaid
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      )}
                    </div>
                    <div className="mt-4 space-y-3 lg:hidden">
                      {walletDisplay.obligations.length > 0
                        ? walletDisplay.obligations.map((row, index) => {
                          const pct = Math.min(100, Math.max(0, row.percentRepaid));
                          return (
                            <div
                              key={`obligation-m-${row.inputName}-${row.totalCost}-${row.amountPaid}`}
                              className="rounded-[12px] border border-[#e4e4e6] bg-white p-4"
                            >
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-[12px] text-[#686868]">#{index + 1}</span>
                                <span className="text-[14px] font-semibold text-[#1e1e1e]">{row.inputName}</span>
                              </div>
                              <div className="space-y-2 border-t border-[#efeff3] pt-3 text-[13px]">
                                <div className="flex justify-between">
                                  <span className="text-[#686868]">Total Cost</span>
                                  <span className="font-medium text-[#1e1e1e]">{formatNaira(row.totalCost)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#686868]">Amount Paid</span>
                                  <span className="font-medium text-[#1e1e1e]">{formatNaira(row.amountPaid)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#686868]">Remaining</span>
                                  <span className="font-medium text-[#1e1e1e]">{formatNaira(row.remainingBalance)}</span>
                                </div>
                                <div className="pt-1">
                                  <div className="mb-1 flex items-center justify-between text-[12px] text-[#686868]">
                                    <span>Repayment</span>
                                    <span>{pct}% repaid</span>
                                  </div>
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#efeff3]">
                                    <div
                                      className="h-full rounded-full bg-[#059669]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                        : null}
                    </div>
                  </>
                )}

                {walletSubTab === 'transactions' && (
                  <div className="mt-4">
                    {walletDisplay.transactions.length === 0 ? (
                      <div className="py-12 text-center">
                        <p className="text-[15px] font-medium text-[#1e1e1e]">Transaction History</p>
                        <p className="mt-2 text-[13px] text-[#686868]">No transactions recorded.</p>
                      </div>
                    ) : (
                      <>
                        <div className="hidden overflow-x-auto lg:block">
                          <div className="min-w-[720px] rounded-[12px] border border-[#e4e4e6] bg-[#fafafa]">
                            <div className="grid grid-cols-[140px_1fr_140px] gap-0 border-b border-[#e4e4e6] px-4 py-3">
                              <span className="text-left text-[13px] text-[#686868]">Date</span>
                              <span className="text-left text-[13px] text-[#686868]">Description</span>
                              <span className="text-left text-[13px] text-[#686868]">Amount</span>
                            </div>
                            <div className="divide-y divide-[#efeff3] bg-white">
                              {walletDisplay.transactions.map((tx, index) => {
                                const row = tx as Record<string, unknown>;
                                const rawDate = row.date ?? row.createdOn ?? row.transactionDate;
                                const dateStr = formatWalletTxDate(rawDate, 'DD MMM YYYY, HH:mm');
                                const desc = formatWalletTxDescription(row);
                                const rawAmt = row.amount ?? row.debit ?? row.credit;
                                const amtStr = formatWalletTxAmount(rawAmt);
                                const rowKey =
                                  typeof row.id === 'string' || typeof row.id === 'number'
                                    ? String(row.id)
                                    : `tx-${index}-${dateStr}`;
                                return (
                                  <div
                                    key={rowKey}
                                    className="grid grid-cols-[140px_1fr_140px] items-center px-4 py-3.5 text-[13px] hover:bg-[#fafafa]"
                                  >
                                    <span className="text-[#686868]">{dateStr}</span>
                                    <span className="pr-2 font-medium text-[#1e1e1e]">{desc}</span>
                                    <span className="font-medium text-[#1e1e1e]">{amtStr}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <div className="mt-4 space-y-3 lg:hidden">
                          {walletDisplay.transactions.map((tx, index) => {
                            const row = tx as Record<string, unknown>;
                            const rawDate = row.date ?? row.createdOn ?? row.transactionDate;
                            const dateStr = formatWalletTxDate(rawDate, 'DD MMM YYYY');
                            const desc = formatWalletTxDescription(row);
                            const rawAmt = row.amount ?? row.debit ?? row.credit;
                            const amtStr = formatWalletTxAmount(rawAmt);
                            const rowKey =
                              typeof row.id === 'string' || typeof row.id === 'number'
                                ? String(row.id)
                                : `tx-m-${index}-${dateStr}`;
                            return (
                              <div key={rowKey} className="rounded-[12px] border border-[#e4e4e6] bg-white p-4">
                                <p className="text-[12px] text-[#686868]">{dateStr}</p>
                                <p className="mt-1 text-[14px] font-semibold text-[#1e1e1e]">{desc}</p>
                                <p className="mt-2 text-[15px] font-semibold text-[#1e1e1e]">{amtStr}</p>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="text-center py-12">
            <p className="text-[#686868] text-[13px]">Activity logs not available in this view</p>
          </div>
        </div>
      )}

      {canEditProfile && farmerUserId && (
        <>
          <UploadLiveImageModal
            isOpen={isUploadImageModalOpen}
            onClose={() => setIsUploadImageModalOpen(false)}
            businessCode={businessCode}
            farmerId={farmerUserId}
            onSuccess={() => {
              void onFarmerUpdated?.();
            }}
          />
          <EditLocationModal
            isOpen={isEditLocationModalOpen}
            onClose={() => setIsEditLocationModalOpen(false)}
            businessCode={businessCode ?? ''}
            currentLocation={{
              state: locationInfo.state,
              lga: locationInfo.lga,
              ward: locationInfo.ward,
            }}
            onSave={(locationData) => void handleUpdateLocation(locationData)}
            isSaving={isUpdatingLocation}
          />
          <EditPersonalInformationModal
            isOpen={isEditPersonalInfoModalOpen}
            onClose={() => setIsEditPersonalInfoModalOpen(false)}
            businessCode={businessCode ?? ''}
            currentInfo={{
              name: personalInfo.name,
              gender: personalInfo.gender,
              dateOfBirth: personalInfo.dateOfBirth,
              phoneNumber: personalInfo.phoneNumber,
              email: personalInfo.email ?? null,
              bvn: personalInfo.bvn ?? null,
              nin: personalInfo.nin ?? null,
            }}
            onSave={(info) => void handleUpdatePersonalInfo(info)}
            isSaving={isUpdatingPersonalInfo}
          />
        </>
      )}
    </div>
  );
};

export default MembershipFarmerDetailsPage;
