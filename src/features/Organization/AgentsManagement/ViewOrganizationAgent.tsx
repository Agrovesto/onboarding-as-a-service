import { House, Pencil } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';

import { Total_Agent_Product_Sold_Icon, Total_Agent_Equity_Paid_Icon, Total_Agent_Input_Disbursed_Icon, Total_Agent_Subscribers_Icon } from '@/components/iconSvgs';
import Modal from '@/components/ui/modal';
import AddOrganizationAgentDrawer, {
  type InitialAgentValues,
} from '@/features/Organization/AgentsManagement/AddOrganizationAgentDrawer';
import { useAppSelector } from '@/hooks';
import {
  assignAgentLocation,
  changeAgentLocation,
  getAgentActivityLog,
  getAgentDetails,
  getAgentInputAllocation,
  getAgentLocationAssignment,
  getAgentPerformanceSummary,
  getAgentSubscribers,
  getAgentTransactionHistory,
  getLocations,
} from '@/services/organization';
import type {
  GetAgentActivityLogResponse,
  GetAgentDetailsResponse,
  GetAgentInputAllocationResponse,
  GetAgentLocationAssignmentResponse,
  GetAgentPerformanceSummaryResponse,
  GetAgentSubscribersResponse,
  GetAgentTransactionHistoryResponse,
  GetLocationsResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { splitAgentDisplayName } from '@/utils/agentName';
import {
  coalesceTrimmedLocationString,
  normalizeLocationListRows,
  resolveLocationActiveStatus,
} from '@/utils/organizationWarehouse';

type OrganizationLocationRow = GetLocationsResponse['data'][number];

interface OrganizationAgentDetailViewModel {
  agentId: number;
  userId: string;
  name: string;
  email: string | null;
  phoneNumber: string;
  state: string;
  lga: string;
  ward: string;
  onBoardedOn: string;
  locations: Array<{
    locationId: number;
    locationName: string;
    locationType: string;
    state: string;
    lga: string;
  }>;
  roles: Array<{
    roleId: number;
    roleName: string;
  }>;
}

type AgentTab =
  | 'performance'
  | 'inputAllocation'
  | 'subscribers'
  | 'transactionHistory'
  | 'locationAssignment'
  | 'activityLogs';

const tabs: Array<{ key: AgentTab; label: string }> = [
  { key: 'performance', label: 'Performance Summary' },
  { key: 'inputAllocation', label: 'Input Allocation' },
  { key: 'subscribers', label: 'Subscribers' },
  { key: 'transactionHistory', label: 'Transaction History' },
  { key: 'locationAssignment', label: 'Location Assignment' },
  { key: 'activityLogs', label: 'Activity Logs' },
];

const numberFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG');
const currencyFormatter: Intl.NumberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

const ACTIVITY_LOG_PAGE_SIZE = 10;

const ViewOrganizationAgent = () => {
  const { agentUserId } = useParams<{ agentUserId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);

  const [activeTab, setActiveTab] = useState<AgentTab>('performance');
  const [agentDetails, setAgentDetails] = useState<OrganizationAgentDetailViewModel | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [performanceData, setPerformanceData] = useState<GetAgentPerformanceSummaryResponse['data'] | null>(null);
  const [inputAllocationData, setInputAllocationData] = useState<GetAgentInputAllocationResponse['data']>([]);
  const [subscribersData, setSubscribersData] = useState<GetAgentSubscribersResponse['data']>([]);
  const [transactionData, setTransactionData] = useState<GetAgentTransactionHistoryResponse['data']>([]);
  const [locationData, setLocationData] = useState<GetAgentLocationAssignmentResponse['data']>([]);
  const [activityData, setActivityData] = useState<GetAgentActivityLogResponse['data']>([]);
  const [activityPageNumber, setActivityPageNumber] = useState<number>(1);
  const [activityTotalPages, setActivityTotalPages] = useState<number>(1);

  const [tabLoading, setTabLoading] = useState<boolean>(false);
  const [tabError, setTabError] = useState<string | null>(null);
  const [isAgentLocationModalOpen, setIsAgentLocationModalOpen] = useState<boolean>(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);

  const fetchDetails = useCallback(async (): Promise<void> => {
    if (!businessCode || !agentUserId) return;
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const response = await getAgentDetails({ businessCode, userId: agentUserId });
      const detailsPayload: GetAgentDetailsResponse['data'] | undefined = Array.isArray(response.data)
        ? (response.data[0] as GetAgentDetailsResponse['data'] | undefined)
        : response.data;
      const firstItem = detailsPayload as Partial<OrganizationAgentDetailViewModel> | undefined;
      if (!firstItem) {
        setAgentDetails(null);
        return;
      }
      setAgentDetails({
        agentId: firstItem.agentId ?? 0,
        userId: firstItem.userId ?? '',
        name: firstItem.name ?? 'N/A',
        email: firstItem.email ?? null,
        phoneNumber: firstItem.phoneNumber ?? '',
        state: firstItem.state ?? '',
        lga: firstItem.lga ?? '',
        ward: firstItem.ward ?? '',
        onBoardedOn: firstItem.onBoardedOn ?? '',
        locations: Array.isArray(firstItem.locations) ? firstItem.locations : [],
        roles: Array.isArray(firstItem.roles) ? firstItem.roles : [],
      });
    } catch (error) {
      console.error('Failed to load organization agent details', error);
      setDetailsError('Unable to load agent details.');
      setAgentDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  }, [businessCode, agentUserId]);

  const fetchActiveTabData = useCallback(async (): Promise<void> => {
    if (!businessCode || !agentUserId) return;
    setTabLoading(true);
    setTabError(null);
    try {
      if (activeTab === 'performance') {
        const response = await getAgentPerformanceSummary({ businessCode, userId: agentUserId });
        setPerformanceData(response.data);
      }
      if (activeTab === 'inputAllocation') {
        const response = await getAgentInputAllocation({ businessCode, userId: agentUserId });
        setInputAllocationData(response.data);
      }
      if (activeTab === 'subscribers') {
        const response = await getAgentSubscribers({ businessCode, userId: agentUserId });
        setSubscribersData(response.data);
      }
      if (activeTab === 'transactionHistory') {
        const response = await getAgentTransactionHistory({ businessCode, userId: agentUserId });
        setTransactionData(response.data);
      }
      if (activeTab === 'locationAssignment') {
        const response = await getAgentLocationAssignment({ businessCode, userId: agentUserId });
        setLocationData(response.data);
      }
      if (activeTab === 'activityLogs') {
        const response = await getAgentActivityLog({
          businessCode,
          userId: agentUserId,
          pageNumber: activityPageNumber,
          pageSize: ACTIVITY_LOG_PAGE_SIZE,
        });
        const rows = Array.isArray(response.data) ? response.data : [];
        setActivityData(rows);
        const totalFromApi =
          typeof response.totalPages === 'number' && response.totalPages > 0
            ? response.totalPages
            : null;
        const totalFromCount =
          typeof response.count === 'number' && response.count > 0
            ? Math.max(1, Math.ceil(response.count / ACTIVITY_LOG_PAGE_SIZE))
            : null;
        setActivityTotalPages(totalFromApi ?? totalFromCount ?? 1);
      }
    } catch (error) {
      console.error(`Failed to load ${activeTab}`, error);
      setTabError('Unable to load this section. Please try again.');
    } finally {
      setTabLoading(false);
    }
  }, [activeTab, businessCode, agentUserId, activityPageNumber]);

  useEffect(() => {
    void fetchDetails();
  }, [fetchDetails]);

  useEffect(() => {
    void fetchActiveTabData();
  }, [fetchActiveTabData]);

  useEffect(() => {
    if (activeTab !== 'activityLogs') {
      setActivityPageNumber(1);
    }
  }, [activeTab]);

  useEffect(() => {
    setActivityPageNumber(1);
  }, [agentUserId]);

  const headerStatus = useMemo(() => {
    const hasRole = (agentDetails?.roles.length ?? 0) > 0;
    return hasRole ? 'Active' : 'Inactive';
  }, [agentDetails?.roles.length]);

  const assignedLocationIds = useMemo(
    () => agentDetails?.locations.map((loc) => loc.locationId) ?? [],
    [agentDetails],
  );

  const agentLocationModalMode: 'assign' | 'change' =
    assignedLocationIds.length > 0 ? 'change' : 'assign';

  const editDrawerInitialValues = useMemo((): InitialAgentValues => {
    const split = splitAgentDisplayName(agentDetails?.name ?? '');
    return {
      ...split,
      email: agentDetails?.email ?? null,
      phoneNumber: agentDetails?.phoneNumber ?? '',
      stateName: agentDetails?.state ?? '',
      lgaName: agentDetails?.lga ?? '',
      wardName: agentDetails?.ward ?? '',
      assignedRoleName: agentDetails?.roles[0]?.roleName ?? '',
      assignedLocationName: agentDetails?.locations[0]?.locationName ?? '',
    };
  }, [agentDetails]);

  if (detailsLoading) {
    return <PageState text="Loading agent details..." />;
  }

  if (detailsError || !agentDetails) {
    return (
      <div className="p-6">
        <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-8 text-center">
          <p className="text-[14px] text-[#D14343]">{detailsError ?? 'Agent details not found.'}</p>
          <Link to="/organization/agents" className="mt-3 inline-block text-[14px] text-[#059669] hover:underline">
            Back to Agent Management
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-2 text-[14px] p-4 px-6 border-b border-[#E8E8EC]">
        <Link to="/organization/agents" className="text-[#686868] hover:text-[#059669]">Agents</Link>
        <span className="text-[#686868]">{'>'}</span>
        <span className="font-medium text-[#059669]">{agentDetails.name}</span>
      </div>

      <div className=" bg-white flex flex-col gap-6">
        <div className=" gap-6 p-4 px-6">
          <div className="p-4 px-6 border border-[#efeff3] rounded-[16px]">

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#efeff3] text-[22px] font-semibold text-[#686868]">
                  {agentDetails.name.charAt(0)}
                </div>
                <div>
                  <p className="text-[13px] text-[#9a9a9a]">{agentDetails.userId}</p>
                  <h2 className="text-[24px] font-semibold text-[#1e1e1e]">{agentDetails.name}</h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled
                  className="rounded-[12px] border border-[#e4e4e6] px-4 py-2 text-[13px] text-[#b0b0b0] cursor-not-allowed"
                >
                  Assign Inputs
                </button>
                <button
                  type="button"
                  onClick={() => setIsAgentLocationModalOpen(true)}
                  className="rounded-[12px] border border-[#e4e4e6] px-4 py-2 text-[13px] text-[#1e1e1e] transition-colors hover:bg-[#f9f9f9]"
                >
                  {agentLocationModalMode === 'change' ? 'Change location' : 'Assign location'}
                </button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {/* <InfoItem label="Status" value={headerStatus} /> */}
              <InfoItem label="Role" value={agentDetails.roles[0]?.roleName ?? 'N/A'} />
              <InfoItem label="Assigned Location" value={agentDetails.locations[0]?.locationName ?? 'N/A'} />
              <InfoItem label="Phone Number" value={agentDetails.phoneNumber || 'N/A'} />
            </div>
          </div>
        </div>

        <div className="p-4 px-6 ">
          <div className="border border-[#E8E8EC] rounded-[16px]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] rounded-t-[12px] p-4 px-6 ">
              <p className="text-[13px] text-[#8f8f8f]">Contact Information</p>
              <button
                type="button"
                onClick={() => setIsEditDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] px-4 py-2 text-[13px] font-medium text-[#1e1e1e] transition-colors hover:bg-[#f9f9f9]"
              >
                <Pencil className="h-4 w-4" />
                Edit details
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 p-4 px-6">
              <InfoItem label="Email" value={agentDetails.email || 'N/A'} />
              <InfoItem label="Phone Number" value={agentDetails.phoneNumber || 'N/A'} />
            </div>
          </div>
        </div>

        <div className="border-y border-[#E8E8EC]  pt-3 px-6">
          <div className="flex flex-wrap gap-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`border-b-2 pb-3 text-[14px] ${activeTab === tab.key
                  ? 'border-[#059669] font-medium text-[#059669]'
                  : 'border-transparent text-[#8f8f8f]'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-6">
          {tabLoading && <PageState text="Loading tab data..." />}
          {!tabLoading && tabError && (
            <div className="rounded-[12px] border border-[#F0D2D2] bg-[#FFF7F7] p-4 text-[13px] text-[#D14343]">
              {tabError}
            </div>
          )}

          {!tabLoading && !tabError && activeTab === 'performance' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <SummaryCard label="Subscribers" value={numberFormatter.format(performanceData?.subscribers ?? 0)} icon={<Total_Agent_Subscribers_Icon />} />
              <SummaryCard label="Inputs Disbursed" value={`${numberFormatter.format(performanceData?.inputDisbursed ?? 0)} Bags`} icon={<Total_Agent_Input_Disbursed_Icon />} />
              <SummaryCard label="Total Equity Paid" value={currencyFormatter.format(performanceData?.equityPaid ?? 0)} icon={<Total_Agent_Equity_Paid_Icon />} />
              <SummaryCard label="Products Sold" value={currencyFormatter.format(performanceData?.productSold ?? 0)} icon={<Total_Agent_Product_Sold_Icon />} />
            </div>
          )}

          {!tabLoading && !tabError && activeTab === 'inputAllocation' && (
            <SimpleTable
              columns={['S/n', 'Input Name', 'Allocated', 'Distributed', 'Remaining']}
              rows={inputAllocationData.map((row, index) => ([
                String(index + 1),
                row.inputName,
                numberFormatter.format(row.allocated),
                numberFormatter.format(row.distributed),
                numberFormatter.format(row.remaining),
              ]))}
              emptyText="No input allocation data available."
            />
          )}

          {!tabLoading && !tabError && activeTab === 'subscribers' && (
            <SimpleTable
              columns={['S/n', 'Farmer Name', 'Input Package', 'Equity Paid (NGN)', 'Status']}
              rows={subscribersData.map((row, index) => ([
                String(index + 1),
                row.farmerName,
                row.inputPackage,
                currencyFormatter.format(row.equityPaid),
                row.status ? 'Active' : 'Inactive',
              ]))}
              emptyText="No subscriber records available."
            />
          )}

          {!tabLoading && !tabError && activeTab === 'transactionHistory' && (
            <SimpleTable
              columns={['S/n', 'Transaction Type', 'Farmer Name', 'Input Type', 'Quantity', 'Amount (NGN)', 'Status']}
              rows={transactionData.map((row, index) => ([
                String(index + 1),
                row.transactionType,
                row.farmerName,
                row.inputType,
                `${numberFormatter.format(row.quantity)} ${row.quantityType}`,
                currencyFormatter.format(row.amount),
                row.status,
              ]))}
              emptyText="No transaction history available."
            />
          )}

          {!tabLoading && !tabError && activeTab === 'locationAssignment' && (
            <SimpleTable
              columns={['S/n', 'Location Name', 'Location Type', 'State', 'LGA', 'Status', 'Current Usage']}
              rows={locationData.map((row, index) => ([
                String(index + 1),
                row.locationName,
                row.locationType,
                row.state,
                row.lga,
                row.isActive ? 'Active' : 'Inactive',
                numberFormatter.format(row.allocation),
              ]))}
              emptyText="No location assignment found."
            />
          )}

          {!tabLoading && !tabError && activeTab === 'activityLogs' && (
            <div className="flex flex-col gap-3">
              {activityData.length === 0 && (
                <p className="text-[13px] text-[#686868]">No activities available.</p>
              )}
              {activityData.length > 0 && (
                <>
                  <div className="max-h-[min(420px,55vh)] overflow-y-auto rounded-[12px] border border-[#efeff3] bg-white p-4 pr-2">
                    <div className="space-y-4">
                      {activityData.map((item) => (
                        <div
                          key={`${item.id}-${item.timeStamp}`}
                          className="flex items-start gap-3 border-b border-[#efeff3] pb-3 last:border-b-0 last:pb-0"
                        >
                          <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-[#059669]" />
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-[#1e1e1e]">{item.activityName}</p>
                            <p className="text-[12px] text-[#8f8f8f]">
                              {moment(item.timeStamp).format('DD MMM, YYYY [at] h:mm A')}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {activityTotalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActivityPageNumber((p) => Math.max(1, p - 1))}
                        disabled={activityPageNumber <= 1}
                        className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Prev
                      </button>
                      <span className="text-[13px] text-[#686868]">
                        Page {activityPageNumber} of {activityTotalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActivityPageNumber((p) => Math.min(activityTotalPages, p + 1))
                        }
                        disabled={activityPageNumber >= activityTotalPages}
                        className="rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {businessCode && agentUserId && (
        <AddOrganizationAgentDrawer
          isOpen={isEditDrawerOpen}
          onClose={() => setIsEditDrawerOpen(false)}
          onSuccess={() => {
            setIsEditDrawerOpen(false);
            void fetchDetails();
          }}
          businessCode={businessCode}
          mode="edit"
          agentUserId={agentUserId}
          initialValues={editDrawerInitialValues}
        />
      )}

      {businessCode && agentUserId && (
        <AgentLocationAssignOrChangeModal
          isOpen={isAgentLocationModalOpen}
          mode={agentLocationModalMode}
          onClose={() => setIsAgentLocationModalOpen(false)}
          businessCode={businessCode}
          agentUserId={agentUserId}
          assignedLocationIds={assignedLocationIds}
          onSuccess={async () => {
            setIsAgentLocationModalOpen(false);
            await fetchDetails();
            if (activeTab === 'locationAssignment') {
              await fetchActiveTabData();
            }
          }}
        />
      )}
    </div>
  );
};

interface AgentLocationAssignOrChangeModalProps {
  isOpen: boolean;
  mode: 'assign' | 'change';
  onClose: () => void;
  businessCode: string;
  agentUserId: string;
  assignedLocationIds: number[];
  onSuccess: () => void | Promise<void>;
}

const AgentLocationAssignOrChangeModal = ({
  isOpen,
  mode,
  onClose,
  businessCode,
  agentUserId,
  assignedLocationIds,
  onSuccess,
}: AgentLocationAssignOrChangeModalProps) => {
  const [locations, setLocations] = useState<OrganizationLocationRow[]>([]);
  const [listLoading, setListLoading] = useState<boolean>(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [selectedLocationRole, setSelectedLocationRole] = useState<'primary' | 'supporting' | ''>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const assignedSet = useMemo(() => new Set(assignedLocationIds), [assignedLocationIds]);

  useEffect(() => {
    if (!isOpen || !businessCode) return;
    setSelectedLocationId('');
    setSelectedLocationRole('');
    setListError(null);
    let cancelled = false;
    const loadLocations = async (): Promise<void> => {
      setListLoading(true);
      try {
        const response = await getLocations({ businessCode });
        const rows = normalizeLocationListRows(response.data);
        const eligible = rows.filter((row) => resolveLocationActiveStatus(row));
        if (!cancelled) {
          setLocations(eligible);
        }
      } catch (error) {
        console.error('Failed to load locations for agent location modal', error);
        if (!cancelled) {
          setListError('Could not load locations. Try again.');
          setLocations([]);
        }
      } finally {
        if (!cancelled) {
          setListLoading(false);
        }
      }
    };
    void loadLocations();
    return () => {
      cancelled = true;
    };
  }, [isOpen, businessCode, assignedLocationIds]);

  const assignedLocationNames = useMemo(
    () => locations.filter((loc) => assignedSet.has(loc.id)).map((loc) => loc.locationName),
    [locations, assignedSet],
  );

  const handleConfirm = async (): Promise<void> => {
    const locationId = Number.parseInt(selectedLocationId, 10);
    if (!Number.isFinite(locationId) || locationId <= 0) {
      toast.error('Please select a location.');
      return;
    }
    if (selectedLocationRole === '') {
      toast.error('Please select a role.');
      return;
    }
    const isPrimary = selectedLocationRole === 'primary';
    setIsSubmitting(true);
    try {
      const result =
        mode === 'change'
          ? await changeAgentLocation(
            { businessCode, userId: agentUserId },
            { locationId, isPrimary },
          )
          : await assignAgentLocation(
            { businessCode, id: String(locationId) },
            { agentUserId: agentUserId.trim(), isPrimary },
          );
      if (result.succeeded === false) {
        toast.error(result.message || (mode === 'change' ? 'Update failed.' : 'Assignment failed.'));
        return;
      }
      toast.success(
        result.message ||
        (mode === 'change' ? 'Location updated successfully.' : 'Location assigned successfully.'),
      );
      await onSuccess();
    } catch (error) {
      console.error(mode === 'change' ? 'changeAgentLocation failed' : 'assignAgentLocation failed', error);
      toast.error(
        mode === 'change'
          ? 'Could not change location. Please try again.'
          : 'Could not assign location. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = mode === 'change' ? 'Change location' : 'Assign location';
  const description =
    mode === 'change'
      ? 'Pick a new location for this agent. Their current assignment will be replaced with your selection.'
      : 'Select a location this agent will manage and draw inventory from.';
  let confirmLabel: string;
  if (isSubmitting) {
    confirmLabel = mode === 'change' ? 'Updating...' : 'Assigning...';
  } else {
    confirmLabel = mode === 'change' ? 'Update location' : 'Confirm assignment';
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} width="539px">
      <div className="px-8 pb-6 pt-2">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] border-2 border-[#059669]/35 bg-[#ecfdf5]">
            <House className="h-8 w-8 text-[#059669]" strokeWidth={1.5} />
          </div>
          <h2 className="text-[18px] font-semibold text-[#1e1e1e]">{title}</h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#686868]">
            {description}
          </p>
        </div>

        <div className="mt-6 border-t border-[#efeff3] pt-6">
          <label htmlFor="agent-location-select" className="mb-2 block text-left text-[13px] font-medium text-[#1e1e1e]">
            Select location
          </label>
          {listLoading && (
            <p className="text-[13px] text-[#686868]">Loading locations...</p>
          )}
          {!listLoading && listError && (
            <p className="text-[13px] text-[#D14343]">{listError}</p>
          )}
          {!listLoading && !listError && (
            <select
              id="agent-location-select"
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full appearance-none rounded-[12px] border border-[#E4E4E6] bg-white px-4 py-3 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
            >
              <option value="">Select</option>
              {locations.map((loc) => {
                const typeLabel = coalesceTrimmedLocationString(loc.locationTypeName);
                return (
                  <option key={loc.id} value={String(loc.id)} disabled={assignedSet.has(loc.id)}>
                    {loc.locationName}
                    {typeLabel !== '' ? ` — ${typeLabel}` : ''}
                    {assignedSet.has(loc.id) ? ' (Already assigned to this agent)' : ''}
                  </option>
                );
              })}
            </select>
          )}
          {!listLoading && !listError && assignedLocationNames.length > 0 && (
            <p className="mt-2 text-[12px] text-[#059669]">
              Already assigned: {assignedLocationNames.join(', ')}
            </p>
          )}
          {!listLoading && !listError && locations.length === 0 && (
            <p className="mt-2 text-[12px] text-[#686868]">
              No locations are available to assign. Add a location or check that locations are active, then try again.
            </p>
          )}

          <label
            htmlFor="agent-location-role"
            className="mb-2 mt-4 block text-left text-[13px] font-medium text-[#1e1e1e]"
          >
            Role
          </label>
          <select
            id="agent-location-role"
            value={selectedLocationRole}
            onChange={(e) => setSelectedLocationRole(e.target.value as 'primary' | 'supporting' | '')}
            className="w-full appearance-none rounded-[12px] border border-[#E4E4E6] bg-white px-4 py-3 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]"
          >
            <option value="">Select</option>
            <option value="primary">Primary Agent</option>
            <option value="supporting">Supporting Agent</option>
          </select>
        </div>

        <div className="mt-8 flex gap-3 border-t border-[#efeff3] pt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 rounded-[12px] border border-[#e4e4e6] bg-white py-3 text-[14px] font-medium text-[#686868] transition-colors hover:bg-[#fafafa] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={
              isSubmitting ||
              !selectedLocationId ||
              selectedLocationRole === '' ||
              listLoading ||
              Boolean(listError)
            }
            className="flex-1 rounded-[12px] bg-[#059669] py-3 text-[14px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface InfoItemProps {
  label: string;
  value: string;
}

const InfoItem = ({ label, value }: InfoItemProps) => (
  <div>
    <p className="text-[13px] text-[#8f8f8f]">{label}</p>
    <p className="text-[15px] font-medium text-[#1e1e1e]">{value}</p>
  </div>
);

interface SummaryCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
}

const SummaryCard = ({ label, value, icon }: SummaryCardProps) => (
  <div className="rounded-[12px] border border-[#e4e4e6] bg-white p-4 flex flex-col  justify-center gap-2">
    <div className="flex items-center gap-2">
      {icon}
    </div>
    <p className="text-[13px] text-[#8f8f8f]">{label}</p>
    <p className="text-[20px] font-semibold leading-none text-[#1e1e1e]">{value}</p>
  </div>
);

interface SimpleTableProps {
  columns: string[];
  rows: string[][];
  emptyText: string;
}

const SimpleTable = ({ columns, rows, emptyText }: SimpleTableProps) => {
  return (
    <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
      <table className="min-w-full">
        <thead className="bg-[#fafafa]">
          <tr>
            {columns.map((column) => (
              <th key={column} className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#efeff3]">
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="p-6 text-center text-[13px] text-[#686868]">{emptyText}</td>
            </tr>
          )}
          {rows.map((row, rowIndex) => (
            <tr key={`${row.join('-')}-${rowIndex}`} className="hover:bg-[#fafafa]">
              {row.map((cell, cellIndex) => (
                <td key={`${cell}-${cellIndex}`} className="px-4 py-3 text-[13px] text-[#686868]">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

interface PageStateProps {
  text: string;
}

const PageState = ({ text }: PageStateProps) => (
  <div className="flex items-center justify-center py-16">
    <p className="text-[14px] text-[#686868]">{text}</p>
  </div>
);

export default ViewOrganizationAgent;
