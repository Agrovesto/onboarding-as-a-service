import { CirclePlus, Eye, RefreshCcw, Trash2 } from 'lucide-react';
import moment from 'moment';
import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { Pencil_Icon, User_sharing_Icon } from '@/assets/images';
import type { GetOrganizationFarmerDetailResponse } from '@/services/organization/type';

const formatDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('DD MMM YYYY');
};

const getInitials = (name: string | undefined): string => {
  const safe = name ?? '';
  return (
    safe
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U'
  );
};

export interface OrganizationFarmerOverviewTabProps {
  farmerDetail: GetOrganizationFarmerDetailResponse['data'];
  basePath: string;
  membershipSectionTitle: string;
  onOpenLinkMembership: () => void;
  onRemoveMembershipClick: (payload: { membershipId: number; membershipName: string }) => void;
  onOpenAssignAgent: () => void;
  onOpenChangeAgent: () => void;
  onRemoveAgentClick: (payload: { agentId: number; agentName: string }) => void;
  isRemovingAgent: boolean;
  onOpenUploadLiveImage: () => void;
  onOpenEditPersonalInfo: () => void;
  onOpenEditLocation: () => void;
}

const OrganizationFarmerOverviewTab = ({
  farmerDetail,
  basePath,
  membershipSectionTitle,
  onOpenLinkMembership,
  onRemoveMembershipClick,
  onOpenAssignAgent,
  onOpenChangeAgent,
  onRemoveAgentClick,
  isRemovingAgent,
  onOpenUploadLiveImage,
  onOpenEditPersonalInfo,
  onOpenEditLocation,
}: OrganizationFarmerOverviewTabProps) => {
  const personalInfo = farmerDetail;
  const agentRows = farmerDetail.agents;

  const initials = useMemo(() => getInitials(farmerDetail.name), [farmerDetail.name]);

  const cropTypeLabel = useMemo((): string => {
    const items = farmerDetail.valueChainItems;
    if (items.length === 0) return 'N/A';
    const primaryValueChain = items[0];
    const typeName = primaryValueChain.valueChainType.trim();
    const itemName = primaryValueChain.itemName.trim();
    if (typeName && itemName) return `${typeName} / ${itemName}`;
    return typeName || itemName || 'N/A';
  }, [farmerDetail.valueChainItems]);

  const farmSizeTotalHa = farmerDetail.farmSize;
  const farmerImageUrl: string | null = farmerDetail.farmerImage ?? null;
  const dateOfBirth: string | undefined = farmerDetail.dateOfBirth ?? undefined;

  return (
    <div className="space-y-6 p-4 lg:mb-0 mb-20">
      <div className="bg-[#ffffff] border border-[#E4E4E6] rounded-[16px] p-6">
        <div className="flex flex-col gap-4 lg:flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-6">
            {farmerImageUrl ? (
              <img
                src={farmerImageUrl}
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
          <button
            type="button"
            onClick={onOpenUploadLiveImage}
            className="flex lg:w-auto w-full items-center justify-center gap-2 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <img src={User_sharing_Icon} alt="user sharing" />
            Upload live image
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between lg:w-[410.32px] w-full gap-4">
          <div className="flex items-start gap-[7px] flex-col">
            <p className="text-[#686868] text-[13px]">Status</p>
            <div className="bg-[#d1fae5] text-[#059669] px-3 py-1 rounded-full text-[13px] font-medium">
              Active
            </div>
          </div>
          <div className="flex items-start gap-[7px] flex-col">
            <p className="text-[#686868] text-[13px]">Level</p>
            <p className="text-[#1e1e1e] text-[13px] font-medium">{personalInfo.level || 'N/A'}</p>
          </div>
          <div className="flex items-start gap-[7px] flex-col">
            <p className="text-[#686868] text-[13px]">Date Registered</p>
            <p className="text-[#1e1e1e] text-[13px] font-medium">
              {formatDate(personalInfo.createdOn)}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6] flex items-center justify-between">
          <h3 className="text-[#989898] text-[16px] font-medium">Personal Information</h3>
          <button
            type="button"
            onClick={onOpenEditPersonalInfo}
            className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <img src={Pencil_Icon} alt="edit personal information" />
            Edit details
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Gender</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.gender || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Date of Birth</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(dateOfBirth)}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Phone Number</p>
            <div className="flex items-center gap-2">
              <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.phoneNumber || 'N/A'}</p>
            </div>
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
        <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6] flex items-center justify-between">
          <h3 className="text-[#989898] text-[16px] font-medium">Location Details</h3>
          <button
            type="button"
            onClick={onOpenEditLocation}
            className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] transition-colors"
          >
            <img src={Pencil_Icon} alt="edit location details" />
            Edit details
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
          <div>
            <p className="text-[#686868] text-[16px] mb-1">State</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.state || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Local Government Area</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.lga || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Ward</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.ward || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Community / Location</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{personalInfo.location || 'N/A'}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="rounded-t-[16px] bg-[#f8f8f8] mb-4 px-4 py-3 border-b border-[#e4e4e6]">
          <h3 className="text-[#989898] text-[16px] font-medium">Farming Profile</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Crop Type</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">{cropTypeLabel}</p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Farm Size</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">
              {farmSizeTotalHa ? `${farmSizeTotalHa.toLocaleString('en-NG')} ha` : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-[#686868] text-[16px] mb-1">Years of farming</p>
            <p className="text-[#1e1e1e] text-[14px] font-medium">
              {farmerDetail.yearsInAgric ? `${farmerDetail.yearsInAgric} years` : 'N/A'}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-[#989898] text-[16px] font-medium">{membershipSectionTitle}</h3>
          <button
            type="button"
            onClick={onOpenLinkMembership}
            className="inline-flex gap-2 items-center justify-center rounded-[16px] bg-[#ffffff] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa]"
          >
            <CirclePlus className="h-4 w-4" aria-hidden /> Link to Membership
          </button>
        </div>
        {farmerDetail.memberships.length > 0 ? (
          <div className="space-y-4 p-6">
            {farmerDetail.memberships.map((membership, index) => {
              const trimmedMembershipCode = membership.membershipCode?.trim();
              const membershipCode =
                trimmedMembershipCode && trimmedMembershipCode.length > 0
                  ? trimmedMembershipCode
                  : `COOP-${membership.membershipId}`;
              return (
                <div
                  key={membership.membershipId || index}
                  className="border border-[#e4e4e6] rounded-[12px] p-4 md:p-5"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="grid flex-1 grid-cols-1 gap-4 text-[14px] sm:grid-cols-2 lg:grid-cols-2">
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Assigned membership</p>
                        <p className="text-[#1e1e1e] font-medium">{membership.membershipName}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Membership ID</p>
                        <p className="text-[#1e1e1e] font-medium">{membershipCode}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Date assigned</p>
                        <p className="text-[#1e1e1e] font-medium">{formatDate(membership.joinedOn)}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Status in membership</p>
                        {membership.active ? (
                          <span className="inline-flex rounded-full bg-[#d1fae5] px-3 py-1 text-[12px] font-medium text-[#059669]">
                            Active Member
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[#f4f4f5] px-3 py-1 text-[12px] font-medium text-[#686868]">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <Link
                        to={`${basePath}/membership`}
                        state={{ membershipId: membership.membershipId }}
                        className="inline-flex gap-2 items-center justify-center rounded-[16px] bg-[#ffffff] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa]"
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                        View membership
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveMembershipClick({
                            membershipId: membership.membershipId,
                            membershipName: membership.membershipName,
                          })
                        }
                        className="inline-flex items-center gap-2 justify-center  px-3 py-2 text-[13px] font-medium text-[#FF383C] transition-colors "
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-[#686868] text-[13px]">No linked memberships yet</p>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
          <h3 className="text-[#989898] text-[16px] font-medium">Agent information</h3>
        </div>

        {agentRows.length > 0 ? (
          <div className="space-y-4 p-6">
            {agentRows.map((agent) => {
              const agentDisplayId = `AGS-${agent.agentId}`;
              return (
                <div key={agent.agentId} className="border border-[#e4e4e6] rounded-[12px] p-4 md:p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="grid flex-1 grid-cols-1 gap-4 text-[14px] sm:grid-cols-2 lg:grid-cols-2">
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Agent name</p>
                        <p className="text-[#1e1e1e] font-medium">{agent.agentName}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Agent ID</p>
                        <p className="text-[#1e1e1e] font-medium">{agentDisplayId}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Date assigned</p>
                        <p className="text-[#1e1e1e] font-medium">{formatDate(agent.assignedOn)}</p>
                      </div>
                      <div>
                        <p className="text-[#686868] text-[13px] mb-1">Status</p>
                        {agent.active ? (
                          <span className="inline-flex rounded-full bg-[#d1fae5] px-3 py-1 text-[12px] font-medium text-[#059669]">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[#f4f4f5] px-3 py-1 text-[12px] font-medium text-[#686868]">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {agent.agentUserId ? (
                        <Link
                          to={`${basePath}/agents/view-agent/${encodeURIComponent(agent.agentUserId)}`}
                          className="inline-flex items-center gap-2 justify-center rounded-[16px] bg-[#ffffff] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa]"
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                          View Agent
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toast.error('Agent user id not available')}
                          className="inline-flex items-center gap-1 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-2 text-[13px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa]"
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                          View Agent
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenChangeAgent}
                        className="inline-flex items-center gap-2 justify-center rounded-[16px] bg-[#ffffff] border border-[#e4e4e6] px-4 py-2 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa]"
                      >
                        <RefreshCcw className="h-4 w-4" aria-hidden />
                        Change Agent
                      </button>
                      <button
                        type="button"
                        disabled={isRemovingAgent}
                        onClick={() =>
                          onRemoveAgentClick({ agentId: agent.agentId, agentName: agent.agentName })
                        }
                        className="inline-flex items-center gap-2 justify-center  px-3 py-2 text-[13px] font-medium text-[#FF383C] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-8 px-4">
            <p className="text-[#686868] text-[13px]">No assigned agent found</p>
            <button
              type="button"
              onClick={onOpenAssignAgent}
              className="inline-flex items-center justify-center rounded-[12px] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#047857]"
            >
              Assign agents
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizationFarmerOverviewTab;
