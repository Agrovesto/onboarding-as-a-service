import { Eye } from 'lucide-react';
import moment from 'moment';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { FarmListItem } from '@/services/agent/type';
import { FarmerProfileDto } from '@/services/shared/type';

type DefaultFarmerTab = 'overview' | 'farms' | 'wallet' | 'activity';
type OrganizationFarmerTab =
  | 'overview'
  | 'salesHistory'
  | 'financing'
  | 'financePayment'
  | 'farmMapping';

interface ReadOnlyFarmerDetailsPageProps {
  basePath: string;
  farmerData: FarmerProfileDto | null;
  farms: FarmListItem[];
  isLoading: boolean;
  walletData?: { accountBalance?: number; walletProvider?: string } | null;
  isWalletLoading?: boolean;
  pageTitle: string;
  membershipSectionTitle: string;
  /** When true, use design tabs: Overview, Sales History, Financing, Finance payment, Farm Mapping */
  useOrganizationTabLayout?: boolean;
}

const formatDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('DD MMM YYYY');
};

const ReadOnlyFarmerDetailsPage = ({
  basePath,
  farmerData,
  farms,
  isLoading,
  walletData,
  isWalletLoading = false,
  pageTitle,
  membershipSectionTitle,
  useOrganizationTabLayout = false,
}: ReadOnlyFarmerDetailsPageProps) => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const routerLocation = useLocation();
  const [activeDefaultTab, setActiveDefaultTab] = useState<DefaultFarmerTab>(
    (routerLocation.state?.activeTab as DefaultFarmerTab) || 'overview',
  );
  const [activeOrgTab, setActiveOrgTab] = useState<OrganizationFarmerTab>(
    (routerLocation.state?.activeTab as OrganizationFarmerTab) || 'overview',
  );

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
          {useOrganizationTabLayout ? (
            <>
              {(
                [
                  ['overview', 'Overview'],
                  ['salesHistory', 'Sales History'],
                  ['financing', 'Financing'],
                  ['financePayment', 'Finance payment'],
                  ['farmMapping', 'Farm Mapping'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveOrgTab(key)}
                  className={`px-3 py-3 text-[15px] font-medium transition-colors border-b-2 sm:px-4 ${activeOrgTab === key
                      ? 'border-[#059669] text-[#059669]'
                      : 'border-transparent text-[#989898]'
                    }`}
                >
                  {label}
                </button>
              ))}
            </>
          ) : (
            <>
              {(['overview', 'farms', 'wallet', 'activity'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveDefaultTab(tab)}
                  className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeDefaultTab === tab
                      ? 'border-[#059669] text-[#059669]'
                      : 'border-transparent text-[#989898]'
                    }`}
                >
                  {tab === 'wallet'
                    ? 'Wallet'
                    : tab === 'activity'
                      ? 'Activity Logs'
                      : tab[0].toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {((!useOrganizationTabLayout && activeDefaultTab === 'overview') ||
        (useOrganizationTabLayout && activeOrgTab === 'overview')) && (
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
                <div className="flex items-start gap-[7px] flex-col">
                  <p className="text-[#686868] text-[13px]">Date Registered</p>
                  <p className="text-[#1e1e1e] text-[13px] font-medium">{formatDate(personalInfo.dateRegistered)}</p>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between lg:w-[410.32px] w-full gap-4">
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
              </div>
            </div>

            <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
              <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
                <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Personal Information</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
                <div>
                  <p className="text-[#686868] text-[16px] mb-1">Gender</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.gender ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[#686868] text-[16px] mb-1">Date of Birth</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(personalInfo.dateOfBirth)}</p>
                </div>
                <div>
                  <p className="text-[#686868] text-[16px] mb-1">Phone Number</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.phoneNumber ?? 'N/A'}</p>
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
              <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
                <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Location Details</h3>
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
                          <p className="text-[#1e1e1e] font-medium">{membership.membershipType || 'N/A'}</p>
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

            {useOrganizationTabLayout && (
              <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
                {isWalletLoading ? (
                  <p className="text-center text-[13px] text-[#686868]">Loading wallet…</p>
                ) : walletData ? (
                  <div className="space-y-4">
                    <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Wallet</h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[13px] text-[#686868]">Account balance</p>
                        <p className="text-[20px] font-semibold text-[#1e1e1e]">
                          ₦{walletData.accountBalance?.toLocaleString() ?? '0'}
                        </p>
                      </div>
                      <div>
                        <p className="mb-1 text-[13px] text-[#686868]">Wallet provider</p>
                        <p className="text-[14px] font-medium text-[#1e1e1e]">
                          {walletData.walletProvider ?? 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-[13px] text-[#686868]">No wallet information available</p>
                )}
              </div>
            )}
          </div>
        )}

      {((!useOrganizationTabLayout && activeDefaultTab === 'farms') ||
        (useOrganizationTabLayout && activeOrgTab === 'farmMapping')) && (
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
                    <div key={farm.farmId || index} className="grid grid-cols-7 items-center hover:bg-[#fafafa] transition-colors">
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
                  <div key={farm.farmId || index} className="bg-white border border-[#e4e4e6] rounded-[12px] p-4">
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

      {!useOrganizationTabLayout && activeDefaultTab === 'wallet' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          {isWalletLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-[#686868] text-[13px]">Loading wallet information...</div>
            </div>
          ) : walletData ? (
            <div className="space-y-4">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold mb-4">Wallet Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-[#686868] text-[13px] mb-1">Account Balance</p>
                  <p className="text-[#1e1e1e] text-[20px] font-semibold">
                    ₦{walletData.accountBalance?.toLocaleString() || '0.00'}
                  </p>
                </div>
                <div>
                  <p className="text-[#686868] text-[13px] mb-1">Wallet Provider</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{walletData.walletProvider || 'N/A'}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-[#686868] text-[13px]">No wallet information available</p>
            </div>
          )}
        </div>
      )}

      {!useOrganizationTabLayout && activeDefaultTab === 'activity' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="text-center py-12">
            <p className="text-[#686868] text-[13px]">Activity logs not available in this view</p>
          </div>
        </div>
      )}

      {useOrganizationTabLayout && activeOrgTab === 'salesHistory' && (
        <div className="mx-4 mb-8 rounded-[16px] border border-[#e4e4e6] bg-white p-8">
          <p className="text-center text-[15px] font-medium text-[#1e1e1e]">Sales history</p>
          <p className="mt-2 text-center text-[13px] text-[#686868]">
            Sales data will appear here.
          </p>
        </div>
      )}

      {useOrganizationTabLayout && activeOrgTab === 'financing' && (
        <div className="mx-4 mb-8 rounded-[16px] border border-[#e4e4e6] bg-white p-8">
          <p className="text-center text-[15px] font-medium text-[#1e1e1e]">Financing</p>
          <p className="mt-2 text-center text-[13px] text-[#686868]">
            Financing packages will appear here.
          </p>
        </div>
      )}

      {useOrganizationTabLayout && activeOrgTab === 'financePayment' && (
        <div className="mx-4 mb-8 rounded-[16px] border border-[#e4e4e6] bg-white p-8">
          <p className="text-center text-[15px] font-medium text-[#1e1e1e]">Finance payment</p>
          <p className="mt-2 text-center text-[13px] text-[#686868]">
            Repayment records will appear here.
          </p>
        </div>
      )}
    </div>
  );
};

export default ReadOnlyFarmerDetailsPage;
