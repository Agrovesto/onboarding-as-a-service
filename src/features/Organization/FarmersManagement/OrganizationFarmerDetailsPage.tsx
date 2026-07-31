import { ArrowLeft } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';

import EditLocationModal from '@/components/farmer/EditLocationModal';
import EditPersonalInformationModal from '@/components/farmer/EditPersonalInformationModal';
import RemoveMembershipModal from '@/components/farmer/RemoveMembershipModal';
import UploadLiveImageModal from '@/components/farmer/UploadLiveImageModal';
import LinkOrganizationMembershipModal from '@/features/Organization/FarmersManagement/LinkOrganizationMembershipModal';
import OrganizationFarmerFarmsTab from '@/features/Organization/FarmersManagement/OrganizationFarmerFarmsTab';
import OrganizationFarmerFinancePaymentTab from '@/features/Organization/FarmersManagement/OrganizationFarmerFinancePaymentTab';
import OrganizationFarmerFinancingTab from '@/features/Organization/FarmersManagement/OrganizationFarmerFinancingTab';
import OrganizationFarmerOverviewTab from '@/features/Organization/FarmersManagement/OrganizationFarmerOverviewTab';
import OrganizationFarmerSalesHistoryTab from '@/features/Organization/FarmersManagement/OrganizationFarmerSalesHistoryTab';
import RemoveOrganizationFarmerAgentModal from '@/features/Organization/FarmersManagement/RemoveOrganizationFarmerAgentModal';
import SelectOrganizationFarmerAgentModal from '@/features/Organization/FarmersManagement/SelectOrganizationFarmerAgentModal';
import { updateFarmerProfile } from '@/services/agent';
import {
  OrganizationRemoveFarmerFromAgent,
  OrganizationRemoveMembershipFromFarmer,
} from '@/services/organization';
import type { GetOrganizationFarmerDetailResponse } from '@/services/organization/type';

type OrganizationFarmerTab =
  | 'overview'
  | 'salesHistory'
  | 'financing'
  | 'financePayment'
  | 'farms';

interface OrganizationFarmerDetailsPageProps {
  basePath: string;
  farmerDetailRaw: GetOrganizationFarmerDetailResponse['data'] | null;
  isLoading: boolean;
  pageTitle: string;
  membershipSectionTitle: string;
  businessCode: string | null;
  onFarmerUpdated?: () => void | Promise<void>;
}

const OrganizationFarmerDetailsPage = ({
  basePath,
  farmerDetailRaw,
  isLoading,
  pageTitle,
  membershipSectionTitle,
  businessCode,
  onFarmerUpdated,
}: OrganizationFarmerDetailsPageProps) => {
  const navigate = useNavigate();
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const farmerIdForUpdate: string | undefined = farmerDetailRaw?.userId;

  const [activeTab, setActiveTab] = useState<OrganizationFarmerTab>('overview');
  const [isUploadImageModalOpen, setIsUploadImageModalOpen] = useState<boolean>(false);
  const [isEditLocationModalOpen, setIsEditLocationModalOpen] = useState<boolean>(false);
  const [isEditPersonalInfoModalOpen, setIsEditPersonalInfoModalOpen] = useState<boolean>(false);
  const [isLinkMembershipModalOpen, setIsLinkMembershipModalOpen] = useState<boolean>(false);
  const [removeMembershipTarget, setRemoveMembershipTarget] = useState<{
    membershipId: number;
    membershipName: string;
  } | null>(null);
  const [isRemovingMembership, setIsRemovingMembership] = useState<boolean>(false);
  const [agentPicker, setAgentPicker] = useState<
    { open: false } | { open: true; mode: 'assign' | 'change' }
  >({ open: false });
  const [isRemovingAgent, setIsRemovingAgent] = useState<boolean>(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState<boolean>(false);
  const [isUpdatingPersonalInfo, setIsUpdatingPersonalInfo] = useState<boolean>(false);
  const [removeAgentTarget, setRemoveAgentTarget] = useState<{
    agentId: number;
    agentName: string;
  } | null>(null);

  const assignedAgentIdsForPicker = useMemo(() => {
    const agents = farmerDetailRaw?.agents;
    if (!agents?.length) return [];
    return agents.map((a) => a.agentId);
  }, [farmerDetailRaw?.agents]);

  const handleConfirmRemoveAgent = useCallback(async (): Promise<void> => {
    if (!removeAgentTarget || !businessCode || !farmerUserId) {
      toast.error('Missing information to remove agent.');
      return;
    }
    setIsRemovingAgent(true);
    try {
      const result = await OrganizationRemoveFarmerFromAgent({
        businessCode,
        FarmerUserId: farmerUserId,
        agentIds: [removeAgentTarget.agentId],
      });
      if (!result.succeeded) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setRemoveAgentTarget(null);
      if (onFarmerUpdated) {
        await onFarmerUpdated();
      }
    } catch (error: unknown) {
      console.error('OrganizationRemoveFarmerFromAgent failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Failed to remove agent.');
    } finally {
      setIsRemovingAgent(false);
    }
  }, [removeAgentTarget, businessCode, farmerUserId, onFarmerUpdated]);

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

  if (!farmerDetailRaw) {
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

  const farmerDetail = farmerDetailRaw;
  const personalInfo = farmerDetail;

  const handleUpdateLocation = async (locationData: {
    state: string;
    lga: string;
    ward: string;
  }): Promise<void> => {
    if (!businessCode || !farmerIdForUpdate) {
      toast.error('Missing information to update location.');
      return;
    }
    setIsUpdatingLocation(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerIdForUpdate,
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
    if (!businessCode || !farmerIdForUpdate) {
      toast.error('Missing information to update personal details.');
      return;
    }
    setIsUpdatingPersonalInfo(true);
    try {
      await updateFarmerProfile({
        businessCode,
        farmerId: farmerIdForUpdate,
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

  const handleConfirmRemoveMembership = async (): Promise<void> => {
    if (!removeMembershipTarget || !businessCode || !farmerDetail.userId) {
      toast.error('Missing information to remove membership.');
      return;
    }
    setIsRemovingMembership(true);
    try {
      const result = await OrganizationRemoveMembershipFromFarmer({
        businessCode,
        farmerUserId: farmerDetail.userId,
        membershipIds: [removeMembershipTarget.membershipId],
      });
      if (!result.succeeded) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setRemoveMembershipTarget(null);
      if (onFarmerUpdated) {
        await onFarmerUpdated();
      }
    } catch (error: unknown) {
      console.error('OrganizationRemoveMembershipFromFarmer failed', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message;
      toast.error(message ?? 'Failed to remove membership.');
    } finally {
      setIsRemovingMembership(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-4 border-b border-[#e4e4e6] p-4">
        <div className="flex items-center gap-2 text-[16px]">
          <button
            type="button"
            onClick={() => {
              void navigate(-1);
            }}
            className="flex shrink-0 items-center justify-center rounded-[10px] p-1.5 text-[#686868] transition-colors hover:bg-[#f5f5f5] hover:text-[#059669]"
            aria-label={`Back to ${pageTitle}`}
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} aria-hidden />
          </button>
          <span className="text-[#686868]">{pageTitle}</span>
          <span className="font-medium text-[#686868]">&gt;</span>
          <span className="font-medium text-[#059669]">{personalInfo.name}</span>
        </div>
      </div>

      <div className="mb-6 border-b border-[#e4e4e6] px-4">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['overview', 'Overview'],
              ['salesHistory', 'Sales History'],
              ['financing', 'Financing'],
              ['financePayment', 'Finance payment'],
              ['farms', 'Farms'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-3 py-3 text-[15px] font-medium transition-colors border-b-2 sm:px-4 ${activeTab === key
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-[#989898]'
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <OrganizationFarmerOverviewTab
          farmerDetail={farmerDetail}
          basePath={basePath}
          membershipSectionTitle={membershipSectionTitle}
          onOpenLinkMembership={() => setIsLinkMembershipModalOpen(true)}
          onRemoveMembershipClick={setRemoveMembershipTarget}
          onOpenAssignAgent={() => setAgentPicker({ open: true, mode: 'assign' })}
          onOpenChangeAgent={() => setAgentPicker({ open: true, mode: 'change' })}
          onRemoveAgentClick={setRemoveAgentTarget}
          isRemovingAgent={isRemovingAgent}
          onOpenUploadLiveImage={() => setIsUploadImageModalOpen(true)}
          onOpenEditPersonalInfo={() => setIsEditPersonalInfoModalOpen(true)}
          onOpenEditLocation={() => setIsEditLocationModalOpen(true)}
        />
      )}

      {activeTab === 'salesHistory' && farmerUserId && (
        <OrganizationFarmerSalesHistoryTab
          farmerUserId={farmerUserId}
          businessCode={businessCode}
        />
      )}

      {activeTab === 'financing' && farmerUserId && (
        <OrganizationFarmerFinancingTab
          key={`${farmerUserId}-${businessCode ?? ''}`}
          farmerUserId={farmerUserId}
          businessCode={businessCode}
        />
      )}

      {activeTab === 'financePayment' && farmerUserId && (
        <OrganizationFarmerFinancePaymentTab
          key={`${farmerUserId}-${businessCode ?? ''}`}
          farmerUserId={farmerUserId}
          businessCode={businessCode}
        />
      )}

      {activeTab === 'farms' && farmerUserId && (
        <OrganizationFarmerFarmsTab
          key={`${farmerUserId}-${businessCode ?? ''}`}
          farmerUserId={farmerUserId}
          businessCode={businessCode}
        />
      )}

      <LinkOrganizationMembershipModal
        isOpen={isLinkMembershipModalOpen}
        onClose={() => setIsLinkMembershipModalOpen(false)}
        businessCode={businessCode}
        farmerUserId={farmerUserId ?? ''}
        existingMembershipIds={farmerDetail.memberships.map((m) => m.membershipId)}
        onSuccess={onFarmerUpdated}
      />
      <RemoveMembershipModal
        isOpen={removeMembershipTarget != null}
        onClose={() => {
          if (!isRemovingMembership) {
            setRemoveMembershipTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmRemoveMembership()}
        membershipName={removeMembershipTarget?.membershipName}
        isRemoving={isRemovingMembership}
      />
      <SelectOrganizationFarmerAgentModal
        isOpen={agentPicker.open}
        onClose={() => setAgentPicker({ open: false })}
        businessCode={businessCode}
        farmerUserId={farmerDetail.userId}
        mode={agentPicker.open ? agentPicker.mode : 'assign'}
        excludeAgentIds={assignedAgentIdsForPicker}
        onSuccess={onFarmerUpdated}
      />
      <RemoveOrganizationFarmerAgentModal
        isOpen={removeAgentTarget != null}
        onClose={() => {
          if (!isRemovingAgent) {
            setRemoveAgentTarget(null);
          }
        }}
        onConfirm={() => void handleConfirmRemoveAgent()}
        agentName={removeAgentTarget?.agentName}
        isRemoving={isRemovingAgent}
      />
      <UploadLiveImageModal
        isOpen={isUploadImageModalOpen}
        onClose={() => setIsUploadImageModalOpen(false)}
        businessCode={businessCode}
        farmerId={farmerDetail.userId}
        onSuccess={() => {
          void onFarmerUpdated?.();
        }}
      />
      <EditLocationModal
        isOpen={isEditLocationModalOpen}
        onClose={() => setIsEditLocationModalOpen(false)}
        businessCode={businessCode ?? ''}
        currentLocation={{
          state: farmerDetail.state,
          lga: farmerDetail.lga,
          ward: farmerDetail.ward,
        }}
        onSave={(locationData) => void handleUpdateLocation(locationData)}
        isSaving={isUpdatingLocation}
      />
      <EditPersonalInformationModal
        isOpen={isEditPersonalInfoModalOpen}
        onClose={() => setIsEditPersonalInfoModalOpen(false)}
        businessCode={businessCode ?? ''}
        currentInfo={{
          name: farmerDetail.name,
          gender: farmerDetail.gender,
          dateOfBirth: farmerDetail.dateOfBirth ?? '',
          phoneNumber: farmerDetail.phoneNumber,
          email: farmerDetail.email ?? null,
          bvn: farmerDetail.bvn ?? null,
          nin: farmerDetail.nin ?? null,
        }}
        onSave={(info) => void handleUpdatePersonalInfo(info)}
        isSaving={isUpdatingPersonalInfo}
      />
    </div>
  );
};

export default OrganizationFarmerDetailsPage;
