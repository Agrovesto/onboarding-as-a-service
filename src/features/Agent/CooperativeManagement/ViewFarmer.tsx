import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { sharedApis } from '@/services/shared';
import { FarmerDetailDto } from '@/services/shared/type';
import { Trash2 } from 'lucide-react';
import FarmPlotTab from '@/components/ui/FarmPlotTab';
import VisitationLogTab from '@/components/ui/VisitationLogTab';
import toast from 'react-hot-toast';
import moment from 'moment';
import { Link_Coop_Icon, Pencil_Icon, User_sharing_Icon } from '@/assets/images';
import { removeFarmerFromCooperative, updateFarmerProfile } from '@/services/agent';
import LinkCooperativeModal from '@/components/farmer/LinkCooperativeModal';
import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import RemoveCooperativeModal from '@/components/farmer/RemoveCooperativeModal';

const ViewFarmer = () => {
  const { farmerId } = useParams<{ farmerId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [farmerData, setFarmerData] = useState<FarmerDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [walletData, setWalletData] = useState<{ accountBalance?: number; walletProvider?: string } | null>(null);
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'farms' | 'wallet' | 'activity'>('overview');

  // Modal State
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [isUploadImageModalOpen, setIsUploadImageModalOpen] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [selectedCooperativeForRemoval, setSelectedCooperativeForRemoval] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  // Helper functions
  const formatFarmerId = (id: string | number | undefined): string => {
    if (!id) return 'FRM-000000';
    const idStr = String(id);
    const padded = idStr.padStart(6, '0');
    return `FRM-${padded}`;
  };

  const formatCooperativeId = (id: string | number | undefined): string => {
    if (!id) return 'COOP-0000';
    const idStr = String(id);
    const padded = idStr.padStart(4, '0');
    return `COOP-${padded}`;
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
        const response = await sharedApis.farmerDetail({ userId: farmerId });
        setFarmerData(response.data);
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
          setWalletData(response?.data?.data || null);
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
      const response = await sharedApis.farmerDetail({ userId: farmerId });
      setFarmerData(response.data);
    } catch (error) {
      console.error('Error refreshing farmer data:', error);
    }
  };

  // Handle remove farmer from cooperative - opens confirmation modal
  const handleRemoveCooperativeClick = (cooperativeId: number, cooperativeName: string) => {
    setSelectedCooperativeForRemoval({ id: cooperativeId, name: cooperativeName });
    setIsRemoveModalOpen(true);
  };

  // Confirm removal after modal confirmation
  const handleConfirmRemove = async () => {
    if (!selectedCooperativeForRemoval || !farmerData?.farmer.id || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    setIsRemoving(true);
    try {
      await removeFarmerFromCooperative({
        businessCode,
        cooperativeId: selectedCooperativeForRemoval.id,
        farmerId: farmerData.farmer.id,
      });

      toast.success('Farmer removed from cooperative successfully');
      setIsRemoveModalOpen(false);
      setSelectedCooperativeForRemoval(null);

      // Refresh farmer data
      const response = await sharedApis.farmerDetail({ userId: farmerId });
      setFarmerData(response.data);
    } catch (error: unknown) {
      console.error('Error removing farmer from cooperative:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(errorMessage || 'Failed to remove farmer from cooperative');
    } finally {
      setIsRemoving(false);
    }
  };

  // Handle update farmer profile
  const handleUpdateProfile = async () => {
    if (!farmerData?.farmer.id || !businessCode) {
      toast.error('Missing required information');
      return;
    }

    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerData.farmer.id,
      });

      toast.success('Farmer profile updated successfully');

      // Refresh farmer data
      const response = await sharedApis.farmerDetail({ userId: farmerId });
      setFarmerData(response.data);
    } catch (error: unknown) {
      console.error('Error updating farmer profile:', error);
      const errorMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(errorMessage || 'Failed to update farmer profile');
    }
  };


  if (isLoading) {
    return (
      <div className="w-full">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="flex items-center justify-center py-12">
            <div className="text-[#686868] text-[13px]">Loading farmer details...</div>
          </div>
        </div>
      </div>
    );
  }

  if (!farmerData) {
    return (
      <div className="w-full">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="flex items-center justify-center py-12">
            <div className="text-[#686868] text-[13px]">Farmer not found</div>
          </div>
        </div>
      </div>
    );
  }

  const farmer = farmerData.farmer;
  // Check both farmerImage sources: root level and farmer level
  const farmerImageUrl = farmerData.farmerImage?.imageKey || farmer.farmerImage;

  const getInitials = (name: string) => {
    return name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  return (
    <div className="w-full">
      {/* Breadcrumb Navigation */}
      <div className="mb-4">
        <div className="flex items-center gap-2 text-[13px]">
          <Link to="/agent/farmers" className="text-[#686868] hover:text-[#059669]">
            Farmers
          </Link>
          <span className="text-[#686868]">&gt;</span>
          <span className="text-[#059669] font-medium">{farmer.name}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-[#e4e4e6]">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-3 text-[13px] font-medium transition-colors border-b-2 ${activeTab === 'overview'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('farms')}
            className={`px-4 py-3 text-[13px] font-medium transition-colors border-b-2 ${activeTab === 'farms'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Farms
          </button>
          <button
            onClick={() => setActiveTab('wallet')}
            className={`px-4 py-3 text-[13px] font-medium transition-colors border-b-2 ${activeTab === 'wallet'
                ? 'text-[#059669] border-[#059669]'
                : 'text-[#989898] border-transparent'
              }`}
          >
            Wallet
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-3 text-[13px] font-medium transition-colors border-b-2 ${activeTab === 'activity'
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
        <div className="space-y-6">
          {/* Farmer Profile Card */}
          <div className="bg-[#ffffff]  border border-[#e4e4e6] rounded-[16px] p-6 relative">
            <button
              onClick={() => setIsUploadImageModalOpen(true)}
              className="absolute top-6 right-6 flex items-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
            >
              <img src={User_sharing_Icon} alt="user sharing" className="" />
              Upload live image
            </button>

            <div className="flex items-center gap-6">
              {/* Profile Picture */}
              <div className="flex-shrink-0">
                {farmerImageUrl ? (
                  <img
                    src={farmerImageUrl}
                    alt={farmer.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-white"
                  />
                ) : (
                  <div className=" h-24 rounded-full bg-white flex items-center justify-center border-2 border-white">
                    <span className="text-[#686868] text-[32px] font-medium">
                      {getInitials(farmer.name)}
                    </span>
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                <div className="mb-2">
                  <p className="text-[#686868] text-[13px] mb-1">
                    {formatFarmerId(farmer.userId || farmer.id)}
                  </p>
                  <h2 className="text-[#1e1e1e] text-[20px] font-semibold mb-3">{farmer.name}</h2>
                </div>


              </div>
            </div>
            <div className="flex items-center justify-between w-[410.32px] gap-4">
              {/* Status Badge */}
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Status</p>
                <div className="bg-[#d1fae5] text-[#059669] px-3 py-1 rounded-full text-[13px] font-medium">
                  Active
                </div>
              </div>

              {/* Level */}
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Level</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">Tier 1</p>
              </div>

              {/* Date Registered */}
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Date Registered</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">
                  {formatDate(farmer.onBoardedOn)}
                </p>
              </div>
            </div>
          </div>

          {/* Personal Information Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="flex items-center justify-between bg-[#f8f8f8] mb-4 p-6 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Personal Information</h3>
              <button
                onClick={handleUpdateProfile}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Pencil_Icon} alt="pencil" className="" />
                Edit details
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Gender</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Date of Birth</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {farmer.dateOfBirth}
                </p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Phone Number</p>
                <div className="flex items-center gap-2">
                  <p className="text-[#1e1e1e] text-[14px] font-medium">
                    {farmer.phoneNumber || 'N/A'}
                  </p>
                  {farmer.isNinVerified && (
                    <span className="bg-[#d1fae5] text-[#059669] px-2 py-0.5 rounded-full text-[11px] font-medium">
                      Verified
                    </span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Email Address</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">BVN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {farmer.bvn ? maskBVN(farmer.bvn) : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">NIN</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.nin || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Location Details Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="flex items-center justify-between bg-[#f8f8f8] mb-4 p-6 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Location Details</h3>
              <button
                onClick={handleUpdateProfile}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Pencil_Icon} alt="pencil" className="" />
                Edit details
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <p className="text-[#686868] text-[13px] mb-1">State</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.state || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Local Government Area</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.lga || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Ward</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farmer.ward || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[13px] mb-1">Community / Location</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">
                  {farmer.location || 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Cooperative Information Section */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="flex items-center justify-between bg-[#f8f8f8] mb-4 p-6 border-b border-[#e4e4e6]">
              <h3 className="text-[#1e1e1e] text-[16px] font-semibold">Cooperative Information</h3>
              <button
                onClick={() => setIsLinkModalOpen(true)}
                className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
              >
                <img src={Link_Coop_Icon} alt="link cooperative" className="" />
                Link to cooperative
              </button>
            </div>

            {farmerData.cooperatives && farmerData.cooperatives.length > 0 ? (
              <div className="space-y-4">
                {farmerData.cooperatives.map((cooperative, index) => (
                  <div
                    key={cooperative.id || index}
                    className=" border border-[#e4e4e6] rounded-[12px] m-6 p-6 flex items-center justify-between"
                  >
                    <div className="flex flex-col gap-6 w-[318px] ">
                      <div className="flex items-start justify-between gap-6">
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[13px]">Assigned Cooperative</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {cooperative.name}
                          </p>
                        </div>
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[13px]"> Cooperative ID</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {formatCooperativeId(cooperative.id || cooperative.userId)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-6">
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[13px]"> Date Assigned</p>
                          <p className="text-[#1e1e1e] text-[14px] font-semibold mb-1">
                            {formatDate(cooperative.onBoardedOn)}
                          </p>
                        </div>
                        <div className="flex items-start gap-2 flex-col">
                          <p className="text-[#686868] text-[13px]"> Status in Cooperative</p>
                          <p className="text-[#1E1E1E] text-[13px] font-medium">Active Member</p>
                        </div>
                      </div>




                    </div>
                    <button
                      onClick={() => handleRemoveCooperativeClick(cooperative.id, cooperative.name)}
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
                <p className="text-[#686868] text-[13px]">No cooperative assigned</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'farms' && (
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <FarmPlotTab plots={farmerData.plotDetails} />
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
                    ₦{walletData?.accountBalance?.toLocaleString() || '0.00'}
                  </p>
                </div>
                <div>
                  <p className="text-[#686868] text-[13px] mb-1">Wallet Provider</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">
                    {walletData?.walletProvider || 'N/A'}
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
          <VisitationLogTab visits={farmerData.visitations} />
        </div>
      )}

      {/* Link Cooperative Modal */}
      <LinkCooperativeModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        businessCode={businessCode}
        farmerId={farmerData?.farmer.id || 0}
        onSuccess={refreshFarmerData}
      />

      {/* Upload Live Image Modal */}
      <UploadLiveImageModal
        isOpen={isUploadImageModalOpen}
        onClose={() => setIsUploadImageModalOpen(false)}
        businessCode={businessCode}
        farmerId={farmerData?.farmer.id || 0}
        onSuccess={refreshFarmerData}
      />

      {/* Remove Cooperative Confirmation Modal */}
      <RemoveCooperativeModal
        isOpen={isRemoveModalOpen}
        onClose={() => {
          setIsRemoveModalOpen(false);
          setSelectedCooperativeForRemoval(null);
        }}
        onConfirm={handleConfirmRemove}
        cooperativeName={selectedCooperativeForRemoval?.name}
        isRemoving={isRemoving}
      />
    </div>
  );
};

export default ViewFarmer;
