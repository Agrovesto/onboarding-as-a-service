import { Trash2 } from 'lucide-react';
import moment from 'moment';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams, Link } from 'react-router-dom';

import { Link_Coop_Icon, Pencil_Icon, User_sharing_Icon } from '@/assets/images';
import EditLocationModal from '@/components/farmer/EditLocationModal';
import EditPersonalInformationModal from '@/components/farmer/EditPersonalInformationModal';
import LinkMembershipModal from '@/components/farmer/LinkMembershipModal';
import RemoveMembershipModal from '@/components/farmer/RemoveMembershipModal';
import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import { getFarmerProfile, removeFarmerFromMembership, updateFarmerProfile } from '@/services/agent';
import { sharedApis } from '@/services/shared';
import { FarmerProfileDto } from '@/services/shared/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewFarmer = () => {
  const { farmerId } = useParams<{ farmerId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [farmerData, setFarmerData] = useState<FarmerProfileDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [walletData, setWalletData] = useState<{ accountBalance?: number; walletProvider?: string } | null>(null);
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'farms' | 'wallet' | 'activity'>('overview');


  // Modal State
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isUploadImageModalOpen, setIsUploadImageModalOpen] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [isEditLocationModalOpen, setIsEditLocationModalOpen] = useState(false);
  const [isEditPersonalInfoModalOpen, setIsEditPersonalInfoModalOpen] = useState(false);
  const [selectedMembershipForRemoval, setSelectedMembershipForRemoval] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [isUpdatingPersonalInfo, setIsUpdatingPersonalInfo] = useState(false);

  // Helper functions
  const formatFarmerId = (id: string | number | undefined): string => {
    if (!id) return 'FRM-000000';
    const idStr = String(id);
    const padded = idStr.padStart(6, '0');
    return `FRM-${padded}`;
  };

  const formatMembershipId = (id: string | number | undefined): string => {
    if (!id) return 'MEM-0000';
    const idStr = String(id);
    const padded = idStr.padStart(4, '0');
    return `MEM-${padded}`;
  };

  const maskBVN = (bvn: string | undefined): string => {
    if (!bvn || bvn.length < 6) return bvn || 'N/A';
    const first4 = bvn.substring(0, 4);
    const last2 = bvn.substring(bvn.length - 2);
    const dots = '.'.repeat(Math.max(0, bvn.length - 6));
    return `${first4}${dots}${last2}`;
  };

  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('DD MMM YYYY');
  };

  useEffect(() => {
    const fetchFarmerDetail = async () => {
      if (!farmerId) {
        toast.error('Farmer ID is required');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const response = await getFarmerProfile({ userId: farmerId });
        // getFarmerProfile returns FarmerProfileDto directly (response.data.data)
        if (response) {
          setFarmerData(response);
        }
      } catch (error) {
        console.error('Error fetching farmer details:', error);
        toast.error('Failed to load farmer details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFarmerDetail();
  }, [farmerId]);

  useEffect(() => {
    const fetchWalletData = async () => {
      if (activeTab === 'wallet' && farmerId && businessCode) {
        setIsWalletLoading(true);
        try {
          const env = import.meta.env.VITE_ENV || 'production';
          const response = await sharedApis.getUserWallet({
            userId: farmerId,
            businessCode,
            env,
          });
          setWalletData(response.data.data || null);
        } catch (error) {
          console.error('Error fetching wallet data:', error);
          toast.error('Failed to load wallet information');
        } finally {
          setIsWalletLoading(false);
        }
      }
    };

    fetchWalletData();
  }, [activeTab, farmerId, businessCode]);

  // Refresh farmer data helper
  const refreshFarmerData = async () => {
    if (!farmerId) return;
    try {
      const response = await getFarmerProfile({ userId: farmerId });
      if (response) {
        setFarmerData(response);
      }
    } catch (error) {
      console.error('Error refreshing farmer data:', error);
    }
  };

  // Handle remove farmer from membership - opens confirmation modal
  const handleRemoveMembershipClick = (membershipId: number, membershipName: string) => {
    setSelectedMembershipForRemoval({ id: membershipId, name: membershipName });
    setIsRemoveModalOpen(true);
  };

  // Confirm removal after modal confirmation
  const handleConfirmRemove = async () => {
    if (!selectedMembershipForRemoval || !farmerId || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsRemoving(true);
    try {
      await removeFarmerFromMembership({
        businessCode,
        cooperativeId: selectedMembershipForRemoval.id,
        farmerId: farmerId || '',
      });

      toast.success('Farmer removed from membership successfully');
      setIsRemoveModalOpen(false);
      setSelectedMembershipForRemoval(null);

      // Refresh farmer data
      const response = await getFarmerProfile({ userId: farmerId });
      if (response) {
        setFarmerData(response);
      }
    } catch (error: unknown) {
      console.error('Error removing farmer from membership:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage || 'Failed to remove farmer from membership');
    } finally {
      setIsRemoving(false);
    }
  };

  // Handle update farmer location
  const handleUpdateLocation = async (locationData: { state: string; lga: string; ward: string }) => {
    if (!farmerId || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsUpdatingLocation(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerId || '',
        payload: {
          state: locationData.state,
          lga: locationData.lga,
          ward: locationData.ward,
          location: locationData.ward, // Use ward as location
        },
      });

      toast.success('Farmer location updated successfully');
      setIsEditLocationModalOpen(false);

      // Refresh farmer data
      const response = await getFarmerProfile({ userId: farmerId });
      if (response) {
        setFarmerData(response);
      }
    } catch (error: unknown) {
      console.error('Error updating farmer location:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage || 'Failed to update farmer location');
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  // Handle update personal information
  const handleUpdatePersonalInfo = async (info: {
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string | null;
    bvn: string | null;
    nin: string | null;
  }) => {
    if (!farmerId || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsUpdatingPersonalInfo(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerId || '',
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

      // Refresh farmer data
      const response = await getFarmerProfile({ userId: farmerId });
      if (response) {
        setFarmerData(response);
      }
    } catch (error: unknown) {
      console.error('Error updating personal information:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(errorMessage || 'Failed to update personal information');
    } finally {
      setIsUpdatingPersonalInfo(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-4">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]"></div>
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
  const farmerImageUrl = farmerData.personalInformation.farmerImage;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  return (
    <div className="w-full">
      {/* Breadcrumb Navigation */}
      <div className="mb-4 border-b border-[#e4e4e6] p-4">
        <div className="flex items-center gap-2 text-[16px]">
          <Link to="/agent/farmers" className="text-[#686868] hover:text-[#059669]">
            Farmers
          </Link>
          <span className="text-[#686868] font-medium">&gt;</span>
          <span className="text-[#059669] font-medium">{personalInfo.name}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-[#e4e4e6] px-4">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'overview'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('farms')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'farms'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Farms
          </button>
          <button
            onClick={() => setActiveTab('wallet')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'wallet'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Wallet
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-3 text-[16px] font-medium transition-colors border-b-2 ${activeTab === 'activity'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Activity Logs
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6 p-4 lg:mb-0 mb-20">
          {/* Farmer Profile Card */}
          <div className="bg-[#F8F8F8]  border border-[#e4e4e6] rounded-[16px] p-6 relative">

            <div className="flex flex-col gap-4 lg:gap-0 lg:flex-row items-center justify-between pb-4">
          
            <div className="flex items-center gap-6">
              {/* Profile Picture */}
              <div className="flex-shrink-0">
                {farmerImageUrl ? (
                  <img
                    src={farmerImageUrl}
                    alt={personalInfo.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-white"
                  />
                ) : (
                  <div className=" h-24 rounded-full w-24 bg-white flex items-center justify-center border-2 border-white">
                    <span className="text-[#686868] text-[32px] font-medium">
                      {getInitials(personalInfo.name)}
                    </span>
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                <div className="mb-2">
                  <p className="text-[#686868] text-[13px] mb-1">
                    {formatFarmerId(personalInfo.userId)}
                  </p>
                  <h2 className="text-[#1e1e1e] text-[20px] font-semibold mb-3">{personalInfo.name}</h2>
                </div>


              </div>
            </div>
            <button
              onClick={() => setIsUploadImageModalOpen(true)}
              className="flex  lg:w-auto w-full items-center justify-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
            >
              <img src={User_sharing_Icon} alt="user sharing" className="" />
              Upload live image
            </button>

            </div>
           
            <div className="flex flex-col lg:flex-row lg:items-center justify-between lg:w-[410.32px] w-full gap-4">
              {/* Status Badge */}
              <div className="flex items-center lg:justify-between  lg:w-[200px] w-full gap-12">
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Status</p>
                <div className={`${personalInfo.isActive ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#fee2e2] text-[#dc2626]'} px-3 py-1 rounded-full text-[13px] font-medium`}>
                  {personalInfo.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>

              {/* Level */}
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Level</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">{personalInfo.farmerLevel || 'N/A'}</p>
              </div>
              </div>
             

              {/* Date Registered */}
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Date Registered</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">
                  {formatDate(personalInfo.dateRegistered)}
                </p>
              </div>
            </div>
          </div>

          {/* Personal Information Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Personal Information</h3>
              <button
                onClick={() => setIsEditPersonalInfoModalOpen(true)}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Pencil_Icon} alt="pencil" className="" />
                Edit details
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Gender</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Date of Birth</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {formatDate(personalInfo.dateOfBirth)}
                </p>
              </div>
              </div>
             

              <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Phone Number</p>
                <div className="flex items-center gap-2">
                  <p className="text-[#1e1e1e] text-[14px] font-medium">
                    {personalInfo.phoneNumber || 'N/A'}
                  </p>
                </div>
              </div>


              <div>
                <p className="text-[#686868] text-[16px] mb-1">Email Address</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.email || 'N/A'}</p>
              </div>
              </div>

              <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[#686868] text-[16px] mb-1">BVN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {personalInfo.bvn ? maskBVN(personalInfo.bvn) : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">NIN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.nin || 'N/A'}</p>
              </div>
              </div>
            </div>
          </div>

          {/* Location Details Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="flex items-center rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6] justify-between">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Location Details</h3>
              <button
                onClick={() => setIsEditLocationModalOpen(true)}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Pencil_Icon} alt="pencil" className="" />
                Edit details
              </button>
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
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {locationInfo.location || 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Membership Information Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] ">
            <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Membership Information</h3>
              <button
                onClick={() => setIsLinkModalOpen(true)}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Link_Coop_Icon} alt="link cooperative" className="" />
                Link to membership
              </button>
            </div>

            {farmerData.cooperativeInformation && farmerData.cooperativeInformation.length > 0 ? (
              <div className="space-y-4">
                {farmerData.cooperativeInformation.map((membership, index) => (
                  <div
                    key={membership.memberShipTypeId || index}
                    className=" border border-[#e4e4e6] rounded-[12px] m-6 p-6 flex items-center justify-between"
                  >
                    <div className="flex flex-col gap-6 w-[318px] ">
                      <div className="flex items-start justify-between gap-6">
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[16px]">Assigned Membership</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {membership.name}
                          </p>
                        </div>
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[16px]"> Membership ID</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {formatMembershipId(membership.memberShipTypeId)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-6">
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[16px]"> Membership Type</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {membership.membershipType || 'N/A'}
                          </p>
                        </div>
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[16px]"> Status in Membership</p>
                          <p className="text-[#1E1E1E] text-[13px] font-medium">Active Member</p>
                        </div>
                      </div>




                    </div>
                    <button
                      onClick={() => handleRemoveMembershipClick(membership.memberShipTypeId, membership.name)}
                      className="flex items-center gap-1 text-[#dc2626] text-[13px] font-medium hover:text-[#b91c1c] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-[#686868] text-[13px]">No membership assigned</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'farms' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="text-center py-12">
            <p className="text-[#686868] text-[13px]">Farm plot details not available in this view</p>
          </div>
        </div>
      )}

      {activeTab === 'wallet' && (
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
                  <p className="text-[#1e1e1e] text-[14px] font-medium">
                    {walletData.walletProvider || 'N/A'}
                  </p>
                </div>
              </div>
              {/* Add more wallet details as needed */}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-[#686868] text-[13px]">No wallet information available</p>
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

      {/* Link Cooperative Modal */}
      <LinkMembershipModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        businessCode={businessCode}
        Id={personalInfo.id}
        onSuccess={refreshFarmerData}
      />

      {/* Upload Live Image Modal */ }
      <UploadLiveImageModal
        isOpen={isUploadImageModalOpen}
        onClose={() => setIsUploadImageModalOpen(false)}
        businessCode={businessCode}
        farmerId={farmerId || ''}
        onSuccess={refreshFarmerData}
      />

      {/* Remove Membership Confirmation Modal */}
      <RemoveMembershipModal
        isOpen={isRemoveModalOpen}
        onClose={() => {
          setIsRemoveModalOpen(false);
          setSelectedMembershipForRemoval(null);
        }}
        onConfirm={handleConfirmRemove}
        membershipName={selectedMembershipForRemoval?.name}
        isRemoving={isRemoving}
      />

      {/* Edit Location Modal */}
      <EditLocationModal
        isOpen={isEditLocationModalOpen}
        onClose={() => setIsEditLocationModalOpen(false)}
        currentLocation={{
          state: locationInfo.state || '',
          lga: locationInfo.lga || '',
          ward: locationInfo.ward || '',
        }}
        onSave={handleUpdateLocation}
        isSaving={isUpdatingLocation}
      />

      {/* Edit Personal Information Modal */}
      <EditPersonalInformationModal
        isOpen={isEditPersonalInfoModalOpen}
        onClose={() => setIsEditPersonalInfoModalOpen(false)}
        currentInfo={{
          name: personalInfo.name || '',
          gender: personalInfo.gender || '',
          dateOfBirth: personalInfo.dateOfBirth || '',
          phoneNumber: personalInfo.phoneNumber || '',
          email: personalInfo.email || null,
          bvn: personalInfo.bvn || null,
          nin: personalInfo.nin || null,
        }}
        onSave={handleUpdatePersonalInfo}
        isSaving={isUpdatingPersonalInfo}
      />
    </div>
  );
};

export default ViewFarmer;
