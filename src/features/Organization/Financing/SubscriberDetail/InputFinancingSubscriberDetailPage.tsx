import { Bell, Download, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import InitiateCommitmentPaymentModal from '../components/InitiateCommitmentPaymentModal';
import InputFinancingTabBar from '../components/InputFinancingTabBar';
import RejectSubscriptionModal from '../components/RejectSubscriptionModal';
import ReleaseInputPackageModal from '../components/ReleaseInputPackageModal';
import { useInputFinancingContextOptional } from '../config/InputFinancingContext';
import type { SubscriberStatusTab } from '../data/inputFinancingMockData';
import { downloadInputFinancingLetter } from '../utils/downloadInputFinancingLetter';
import {
  formatInputFinancingDate,
  SUBSCRIPTION_APPROVAL_STATE,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '../utils/inputFinancingHelpers';

import AgentCompletedFinancingSummary from './tabs/AgentCompletedFinancingSummary';
import AgentCompletedLedgerHistoryTab from './tabs/AgentCompletedLedgerHistoryTab';
import AgentCompletedRepaymentBreakdownTab from './tabs/AgentCompletedRepaymentBreakdownTab';
import AgentRejectedApplicationSummary from './tabs/AgentRejectedApplicationSummary';
import FinancingSnapshotTab from './tabs/FinancingSnapshotTab';
import PackageFinancingSummaryTab from './tabs/PackageFinancingSummaryTab';
import PackageInputsBreakdownTab from './tabs/PackageInputsBreakdownTab';
import PendingApprovalFinancingOverview from './tabs/PendingApprovalFinancingOverview';
import RepaymentHistoryTab from './tabs/RepaymentHistoryTab';

import { useAppSelector } from '@/hooks';
import {
  approveSubscriberForInputFinancing,
  sendCommitmentReminderForInputFinancing,
  getSubscriptionDetailForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { SubscriberType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type SubscriberDetailTabId =
  | 'financing-snapshot'
  | 'repayment-history'
  | 'payment-history'
  | 'financing-summary'
  | 'package-inputs'
  | 'repayment-breakdown'
  | 'full-ledger-history';

const DEFAULT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-snapshot', label: 'Financing Snapshot' },
  { id: 'repayment-history', label: 'Repayment History' },
];

// this is the detail tabs that are used to display the pending approval details
const AGENT_PENDING_APPROVAL_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
];

// this is the detail tabs that are used to display the  commitment paid details
const AGENT_PENDING_COMMITMENT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
  { id: 'payment-history', label: 'Payment History' },
];

// this is the detail tabs that are used to display the completed details
const AGENT_COMPLETED_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'repayment-breakdown', label: 'Repayment Breakdown' },
  { id: 'full-ledger-history', label: 'Full Ledger History' },
];

type LocationState = {
  subscriberName?: string;
  packageName?: string;
  subscriberUserId?: string;
  subscribedOn?: string;
  rejectedOn?: string;
};

const OUTLINE_ACTION_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#686868] bg-[#ffffff] px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6] disabled:opacity-50';

const PRIMARY_ACTION_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#047857] disabled:opacity-50';

const InputFinancingSubscriberDetailPage: React.FC = () => {
  const { subscriptionId: subscriptionIdParam } = useParams<{ subscriptionId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const { isAgent, isOrganization, getListPath } = useInputFinancingContextOptional();
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const location = useLocation();
  const locationState = (location.state ?? {}) as LocationState;

  const subscriptionId = Number(subscriptionIdParam);
  const viewTypeParam = searchParams.get('viewType');
  const viewType: SubscriberType =
    viewTypeParam != null ? Number(viewTypeParam) : SubscriberType.ACTIVE;

  const [activeTab, setActiveTab] = useState<SubscriberDetailTabId>('financing-snapshot');
  const [detail, setDetail] = useState<GetSubscriptionDetailForInputFinancingResponse['data'] | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSendingReminder, setIsSendingReminder] = useState<boolean>(false);
  const [isDownloadingLetter, setIsDownloadingLetter] = useState<boolean>(false);
  const [isApprovingOrRejecting, setIsApprovingOrRejecting] = useState<boolean>(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState<boolean>(false);


  // this is the status tab that is used to determine the actions that are available to the agent
  const statusTab = useMemo((): SubscriberStatusTab | null => {
    const match = Object.entries(SUBSCRIBER_STATUS_TO_VIEW_TYPE).find(
      ([, subscriberViewType]) => subscriberViewType === viewType,
    );
    return match?.[0] != null ? (match[0] as SubscriberStatusTab) : null;
  }, [viewType]);

  // this is the status label that is used to display the status of the subscriber
  const statusLabel = useMemo((): string => {
    if (statusTab == null) return '—';
    return SUBSCRIBER_STATUS_LABELS[statusTab];
  }, [statusTab]);

  const isAgentPendingApproval = useMemo(
    (): boolean =>
      isAgent &&
      (viewType === SubscriberType.PENDING_APPROVAL || statusTab === 'pending-approval'),
    [isAgent, viewType, statusTab],
  );

  const isAgentPendingCommitment = useMemo(
    (): boolean =>
      isAgent &&
      (viewType === SubscriberType.PENDING_COMMITMENT || statusTab === 'pending-commitment'),
    [isAgent, viewType, statusTab],
  );

  const isAgentCommitmentPaid = useMemo(
    (): boolean =>
      isAgent &&
      (viewType === SubscriberType.COMMITMENT_PAID || statusTab === 'commitment-paid'),
    [isAgent, viewType, statusTab],
  );

  const isAgentRejected = useMemo(
    (): boolean =>
      isAgent &&
      (viewType === SubscriberType.REJECTED || statusTab === 'rejected'),
    [isAgent, viewType, statusTab],
  );

  const isAgentCompleted = useMemo(
    (): boolean =>
      isAgent &&
      (viewType === SubscriberType.COMPLETED || statusTab === 'completed'),
    [isAgent, viewType, statusTab],
  );

  const isAgentStatusDetail =
    isAgentPendingApproval ||
    isAgentPendingCommitment ||
    isAgentCommitmentPaid ||
    isAgentRejected ||
    isAgentCompleted;
  const isOrgPendingApproval =
    isOrganization &&
    (viewType === SubscriberType.PENDING_APPROVAL || statusTab === 'pending-approval');

  const detailTabs = useMemo(() => {
    if (isAgentPendingApproval) return AGENT_PENDING_APPROVAL_DETAIL_TABS;
    if (isAgentPendingCommitment || isAgentCommitmentPaid) {
      return AGENT_PENDING_COMMITMENT_DETAIL_TABS;
    }
    if (isAgentCompleted) return AGENT_COMPLETED_DETAIL_TABS;
    return DEFAULT_DETAIL_TABS;
  }, [
    isAgentPendingApproval,
    isAgentPendingCommitment,
    isAgentCommitmentPaid,
    isAgentCompleted,
  ]);

  const subscriberName = detail?.subscriber?.name ?? locationState.subscriberName ?? '—';
  const subscriberUserId = locationState.subscriberUserId ?? '';

  const packageName = useMemo((): string => {
    const fromApi = detail?.package?.packageName ?? detail?.subscriber.package;
    return fromApi ?? locationState.packageName ?? '—';
  }, [detail?.package?.packageName, detail?.subscriber.package, locationState.packageName]);

  const submissionDate = useMemo((): string => {
    const rawDate = locationState.subscribedOn ?? detail?.subscriber.enrollmentDate;
    if (rawDate == null || rawDate.trim() === '') return '—';
    return formatInputFinancingDate(rawDate);
  }, [detail?.subscriber.enrollmentDate, locationState.subscribedOn]);

  const rejectionDate = useMemo((): string => {
    const rawDate = locationState.rejectedOn;
    if (rawDate == null || rawDate.trim() === '') return '—';
    return formatInputFinancingDate(rawDate);
  }, [locationState.rejectedOn]);

  const releaseDate = useMemo((): string => {
    const rawDate = detail?.subscriber.releaseDate;
    if (rawDate == null || rawDate.trim() === '') return '—';
    return formatInputFinancingDate(rawDate);
  }, [detail?.subscriber.releaseDate]);

  const completionDate = useMemo((): string => {
    const rawDate = detail?.subscriber.completionDate;
    if (rawDate == null || rawDate.trim() === '') return '—';
    return formatInputFinancingDate(rawDate);
  }, [detail?.subscriber.completionDate]);

  const totalDuration = useMemo((): string => {
    const fromSubscriber = detail?.subscriber.totalDuration?.trim();
    if (fromSubscriber) return fromSubscriber;
    const fromSnapshot = detail?.financingSnapshot.repaymentDuration?.trim();
    if (fromSnapshot) return fromSnapshot;
    const fromPackage = detail?.package?.repaymentDuration?.trim();
    if (fromPackage) return fromPackage;
    return '—';
  }, [
    detail?.financingSnapshot.repaymentDuration,
    detail?.package?.repaymentDuration,
    detail?.subscriber.totalDuration,
  ]);

  const listPath = getListPath();

  const loadDetail = useCallback(async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(subscriptionId) || subscriptionId <= 0) {
      setDetail(null);
      setLoading(false);
      setError('Invalid subscription.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getSubscriptionDetailForInputFinancing(
        { businessCode },
        subscriptionId,
        viewType,
      );
      if (!response.succeeded || response.data == null) {
        setDetail(null);
        setError(response.message || 'Unable to load subscription detail.');
        return;
      }
      setDetail(response.data);
    } catch (fetchError) {
      console.error('Failed to fetch subscription detail', fetchError);
      setDetail(null);
      setError('Unable to load subscription detail.');
    } finally {
      setLoading(false);
    }
  }, [businessCode, subscriptionId, viewType]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    setActiveTab(detailTabs[0]?.id ?? 'financing-snapshot');
  }, [detailTabs]);

  const handleSendReminder = useCallback(async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(subscriptionId) || subscriptionId <= 0) return;
    if (isSendingReminder) return;

    setIsSendingReminder(true);
    try {
      const response = await sendCommitmentReminderForInputFinancing(
        { businessCode },
        subscriptionId,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to send reminder.');
        return;
      }
      toast.success(response.message || 'Reminder sent.');
    } catch (sendError) {
      console.error('Failed to send reminder', sendError);
      toast.error(getApiErrorMessage(sendError, 'Failed to send reminder.'));
    } finally {
      setIsSendingReminder(false);
    }
  }, [businessCode, isSendingReminder, subscriptionId]);

  const handleDownloadLetter = useCallback(
    async (letterType: 'commitment' | 'commission'): Promise<void> => {
      if (!businessCode || !Number.isFinite(subscriptionId) || subscriptionId <= 0) return;
      if (isDownloadingLetter) return;

      setIsDownloadingLetter(true);
      try {
        await downloadInputFinancingLetter({
          businessCode,
          subscriptionId,
          letterType,
        });
        toast.success('Letter downloaded.');
      } catch (downloadError) {
        console.error('Failed to download letter', downloadError);
        toast.error(
          downloadError instanceof Error ? downloadError.message : 'Failed to download letter.',
        );
      } finally {
        setIsDownloadingLetter(false);
      }
    },
    [businessCode, isDownloadingLetter, subscriptionId],
  );

  const handleEscalateCase = useCallback((): void => {
    toast('Escalate case is not available yet.');
  }, []);

  const handlePaymentInvoice = useCallback((): void => {
    toast('Payment invoice is not available yet.');
  }, []);

  const handleReleaseInputs = useCallback((): void => {
    if (!subscriberUserId) {
      toast.error('Missing subscriber identifier. Please return to the subscribers list and try again.');
      return;
    }
    setIsReleaseModalOpen(true);
  }, [subscriberUserId]);

  const handleApproveOrReject = useCallback(
    async (approvalState: number, rejectionReason: string): Promise<void> => {
      if (!businessCode || !Number.isFinite(subscriptionId) || subscriptionId <= 0) return;
      if (!subscriberUserId) {
        toast.error('Missing subscriber identifier. Please return to the subscribers list and try again.');
        return;
      }
      if (isApprovingOrRejecting) return;

      setIsApprovingOrRejecting(true);
      try {
        const response = await approveSubscriberForInputFinancing(
          { businessCode },
          subscriptionId,
          subscriberUserId,
          { approvalState, rejectionReason },
        );
        if (!response.succeeded) {
          toast.error(response.message || 'Unable to update subscription approval.');
          return;
        }

        toast.success(response.message || 'Subscription review updated.');
        void navigate(getListPath());
      } catch (approvalError) {
        console.error('Failed to update subscription approval', approvalError);
        toast.error(getApiErrorMessage(approvalError, 'Unable to update subscription approval.'));
      } finally {
        setIsApprovingOrRejecting(false);
      }
    },
    [businessCode, subscriptionId, subscriberUserId, isApprovingOrRejecting, navigate, getListPath],
  );

  const handleApprove = useCallback(async (): Promise<void> => {
    await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.APPROVED, '');
  }, [handleApproveOrReject]);

  const handleReject = useCallback(async (rejectionReason: string): Promise<void> => {
    await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.REJECTED, rejectionReason);
    setIsRejectModalOpen(false);
  }, [handleApproveOrReject]);

  const showOrgPendingCommitmentActions =
    !isAgentPendingCommitment &&
    !isAgentPendingApproval &&
    !isAgentCommitmentPaid &&
    (viewType === SubscriberType.PENDING_COMMITMENT || statusTab === 'pending-commitment');
  const showActiveLetterAction =
    !isAgentPendingApproval &&
    !isAgentPendingCommitment &&
    !isAgentCommitmentPaid &&
    (viewType === SubscriberType.ACTIVE || statusTab === 'active');
  const showDefaultActions =
    !isOrgPendingApproval &&
    !isAgentRejected &&
    !isAgentCompleted &&
    !isAgentPendingApproval &&
    !isAgentPendingCommitment &&
    !isAgentCommitmentPaid &&
    !showOrgPendingCommitmentActions &&
    !showActiveLetterAction;

  const tabContent = useMemo(() => {
    if (detail == null) return null;
    switch (activeTab) {
      case 'financing-summary':
        if (isAgentCompleted) {
          return (
            <AgentCompletedFinancingSummary
              snapshot={detail.financingSnapshot}
              packageData={detail.package}
            />
          );
        }
        return (
          <PackageFinancingSummaryTab
            package={detail.package}
            commitmentDetails={
              isAgentCommitmentPaid
                ? {
                  amountPaid: detail.financingSnapshot.commitmentPaid,
                  outstandingBalance: detail.financingSnapshot.commitmentOutstandingBalance,
                  subscriptionType: detail.subscriber.type,
                }
                : undefined
            }
          />
        );
      case 'package-inputs':
        return <PackageInputsBreakdownTab inputBreakdown={detail.inputBreakdown} />;
      case 'repayment-breakdown':
        return (
          <AgentCompletedRepaymentBreakdownTab
            repaymentBreakdown={detail.repaymentBreakdown}
          />
        );
      case 'full-ledger-history':
        return (
          <AgentCompletedLedgerHistoryTab
            ledgerHistory={detail.ledgerHistory}
            repaymentHistory={detail.repaymentHistory}
          />
        );
      case 'financing-snapshot':
        return <FinancingSnapshotTab snapshot={detail.financingSnapshot} />;
      case 'repayment-history':
      case 'payment-history':
        return <RepaymentHistoryTab repaymentHistory={detail.repaymentHistory} />;
      default:
        return null;
    }
  }, [activeTab, detail, isAgentCommitmentPaid, isAgentCompleted]);

  const detailSectionContent = useMemo((): React.ReactNode => {
    if (detail == null) return null;

    if (isAgentRejected) {
      return (
        <AgentRejectedApplicationSummary
          packageData={detail.package}
          subscriber={detail.subscriber}
          packageName={packageName}
        />
      );
    }

    if (isOrgPendingApproval) {
      return <PendingApprovalFinancingOverview packageData={detail.package} />;
    }

    return (
      <section className="rounded-[16px] border border-[#efeff3] bg-white">
        <div className="px-4 pt-4">
          <InputFinancingTabBar
            items={detailTabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            variant="secondary"
          />
        </div>
        {tabContent}
      </section>
    );
  }, [
    activeTab,
    detail,
    detailTabs,
    isAgentRejected,
    isOrgPendingApproval,
    packageName,
    tabContent,
  ]);

  if (!Number.isFinite(subscriptionId) || subscriptionId <= 0) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid subscription.</p>
        <Link to={listPath} className="mt-2 inline-block text-[#059669]">
          Back to Subscribers
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-20 w-full lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
          {isAgentStatusDetail ? (
            <>
              <Link to={listPath} className="text-[13px] font-medium text-[#989898] hover:text-[#059669]">
                {statusLabel}
              </Link>
              <span className="text-[#989898]">{'>'}</span>
              <span className="text-[13px] font-medium text-[#059669]">{subscriberName}</span>
            </>
          ) : (
            <>
              <Link to={listPath} className="text-[#686868] hover:text-[#059669]">
                Subscribers
              </Link>
              <span className="text-[#686868]">{'>'}</span>
              <span className="font-medium text-[#059669]">{statusLabel}</span>
              <span className="text-[#686868]">{'>'}</span>
              <span className="text-[#686868]">{subscriberName}</span>
            </>
          )}
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading subscription…
          </div>
        ) : null}

        {!loading && error ? (
          <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
            {error}
          </div>
        ) : null}

        {!loading && !error && detail ? (
          <div className="flex flex-col gap-4">
            <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
              {isAgentRejected && (
                <div className="flex flex-col gap-6 px-6 py-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center justify-center">
                      <svg
                        width="67"
                        height="67"
                        viewBox="0 0 67 67"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <circle cx="33.5" cy="33.5" r="33.5" fill="#EFEFF3" />
                        <path
                          d="M29.8956 31.9975C28.8959 30.9978 28.396 29.796 28.396 28.3921C28.396 26.9882 28.8959 25.7864 29.8956 24.7867C30.8953 23.787 32.0971 23.2871 33.501 23.2871C34.9049 23.2871 36.1067 23.787 37.1064 24.7867C38.1062 25.7864 38.606 26.9882 38.606 28.3921C38.606 29.796 38.1062 30.9978 37.1064 31.9975C36.1067 32.9972 34.9049 33.4971 33.501 33.4971C32.0971 33.4971 30.8953 32.9972 29.8956 31.9975ZM23.291 43.7071V40.1336C23.291 39.4104 23.4771 38.7457 23.8494 38.1395C24.2216 37.5333 24.7162 37.0706 25.333 36.7515C26.6518 36.0922 27.9919 35.5976 29.3532 35.2679C30.7145 34.9382 32.0971 34.7734 33.501 34.7734C34.9049 34.7734 36.2875 34.9382 37.6488 35.2679C39.0102 35.5976 40.3502 36.0922 41.669 36.7515C42.2859 37.0706 42.7804 37.5333 43.1527 38.1395C43.5249 38.7457 43.711 39.4104 43.711 40.1336V43.7071H23.291Z"
                          fill="#686868"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[13px] text-[#b9b9b9]">Subscriber</p>
                      <h1 className="text-[16px] font-medium text-[#1e1e1e]">{subscriberName}</h1>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Submission Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{submissionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Rejection Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{rejectionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Rejected By</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">Organization</p>
                    </div>
                  </div>
                </div>
              )}

              {isAgentCompleted && (
                <div className="flex flex-col gap-6 px-6 py-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center justify-center">
                      <svg
                        width="67"
                        height="67"
                        viewBox="0 0 67 67"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <circle cx="33.5" cy="33.5" r="33.5" fill="#EFEFF3" />
                        <path
                          d="M29.8956 31.9975C28.8959 30.9978 28.396 29.796 28.396 28.3921C28.396 26.9882 28.8959 25.7864 29.8956 24.7867C30.8953 23.787 32.0971 23.2871 33.501 23.2871C34.9049 23.2871 36.1067 23.787 37.1064 24.7867C38.1062 25.7864 38.606 26.9882 38.606 28.3921C38.606 29.796 38.1062 30.9978 37.1064 31.9975C36.1067 32.9972 34.9049 33.4971 33.501 33.4971C32.0971 33.4971 30.8953 32.9972 29.8956 31.9975ZM23.291 43.7071V40.1336C23.291 39.4104 23.4771 38.7457 23.8494 38.1395C24.2216 37.5333 24.7162 37.0706 25.333 36.7515C26.6518 36.0922 27.9919 35.5976 29.3532 35.2679C30.7145 34.9382 32.0971 34.7734 33.501 34.7734C34.9049 34.7734 36.2875 34.9382 37.6488 35.2679C39.0102 35.5976 40.3502 36.0922 41.669 36.7515C42.2859 37.0706 42.7804 37.5333 43.1527 38.1395C43.5249 38.7457 43.711 39.4104 43.711 40.1336V43.7071H23.291Z"
                          fill="#686868"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[13px] text-[#b9b9b9]">Subscriber</p>
                      <h1 className="text-[16px] font-medium text-[#1e1e1e]">{subscriberName}</h1>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Type</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.type || '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Agent</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.agent || '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Package</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{packageName}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Release Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{releaseDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Completion Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{completionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#b9b9b9]">Total Duration</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{totalDuration}</p>
                    </div>
                  </div>
                </div>
              )}

              {!isAgentRejected && !isAgentCompleted && (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 px-[24px] py-[20px]">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center justify-center">
                        <svg
                          width="67"
                          height="67"
                          viewBox="0 0 67 67"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <circle cx="33.5" cy="33.5" r="33.5" fill="#EFEFF3" />
                          <path
                            d="M29.8956 31.9975C28.8959 30.9978 28.396 29.796 28.396 28.3921C28.396 26.9882 28.8959 25.7864 29.8956 24.7867C30.8953 23.787 32.0971 23.2871 33.501 23.2871C34.9049 23.2871 36.1067 23.787 37.1064 24.7867C38.1062 25.7864 38.606 26.9882 38.606 28.3921C38.606 29.796 38.1062 30.9978 37.1064 31.9975C36.1067 32.9972 34.9049 33.4971 33.501 33.4971C32.0971 33.4971 30.8953 32.9972 29.8956 31.9975ZM23.291 43.7071V40.1336C23.291 39.4104 23.4771 38.7457 23.8494 38.1395C24.2216 37.5333 24.7162 37.0706 25.333 36.7515C26.6518 36.0922 27.9919 35.5976 29.3532 35.2679C30.7145 34.9382 32.0971 34.7734 33.501 34.7734C34.9049 34.7734 36.2875 34.9382 37.6488 35.2679C39.0102 35.5976 40.3502 36.0922 41.669 36.7515C42.2859 37.0706 42.7804 37.5333 43.1527 38.1395C43.5249 38.7457 43.711 39.4104 43.711 40.1336V43.7071H23.291Z"
                            fill="#686868"
                          />
                        </svg>
                      </div>
                      <div>
                        <p className="text-[13px] text-[#9ca3af]">Subscriber</p>
                        <h1 className="text-[16px] font-medium text-[#1e1e1e]">{subscriberName}</h1>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {isOrgPendingApproval ? (
                        <>
                          <button
                            type='button'
                            onClick={() => void handleDownloadLetter('commission')}
                            disabled={isDownloadingLetter || isApprovingOrRejecting}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <Download className='h-4 w-4' />
                            Download commission letter
                          </button>
                          <button
                            type='button'
                            onClick={() => setIsRejectModalOpen(true)}
                            disabled={isApprovingOrRejecting}
                            className='inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#ff383c] bg-white px-4 py-2 text-[13px] font-medium text-[#ff383c] hover:bg-[#fff5f5] disabled:opacity-50'
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M9.9996 10L6 6M6.00043 10L10 6" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>

                            Reject
                          </button>
                          <button
                            type='button'
                            onClick={() => void handleApprove()}
                            disabled={isApprovingOrRejecting}
                            className={PRIMARY_ACTION_CLASS}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z" stroke="white" strokeWidth="0.866667" />
                              <path d="M5.33301 8.33333L6.99967 10L10.6663 6" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>

                            {isApprovingOrRejecting ? 'Approving...' : 'Approve'}
                          </button>
                        </>
                      ) : null}

                      {isAgentCommitmentPaid ? (
                        <button
                          type="button"
                          onClick={handleReleaseInputs}
                          className={PRIMARY_ACTION_CLASS}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1.33594 3H5.84084C6.37128 3 6.88 3.21071 7.25507 3.58579L9.33594 5.66667" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M3.33594 9H1.33594" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M5.66927 5L7.0026 6.33333C7.3708 6.70153 7.3708 7.29847 7.0026 7.66667C6.63442 8.03487 6.03746 8.03487 5.66927 7.66667L4.66927 6.66667C4.09548 7.24047 3.18708 7.305 2.5379 6.81813L2.33594 6.66667" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M3.33594 7.33464V10.3346C3.33594 11.5917 3.33594 12.2202 3.72646 12.6108C4.11698 13.0013 4.74552 13.0013 6.0026 13.0013H12.0026C13.2597 13.0013 13.8882 13.0013 14.2787 12.6108C14.6693 12.2202 14.6693 11.5917 14.6693 10.3346V8.33464C14.6693 7.07757 14.6693 6.44902 14.2787 6.0585C13.8882 5.66797 13.2597 5.66797 12.0026 5.66797H6.33594" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M10.1693 9.33464C10.1693 9.97897 9.64694 10.5013 9.0026 10.5013C8.35827 10.5013 7.83594 9.97897 7.83594 9.33464C7.83594 8.6903 8.35827 8.16797 9.0026 8.16797C9.64694 8.16797 10.1693 8.6903 10.1693 9.33464Z" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Release Inputs
                        </button>
                      ) : null}

                      {isAgentPendingCommitment ? (
                        <>


                          <button
                            type="button"
                            onClick={() => setIsPaymentModalOpen(true)}
                            className={PRIMARY_ACTION_CLASS}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M1.33594 3H5.84084C6.37128 3 6.88 3.21071 7.25507 3.58579L9.33594 5.66667" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M3.33594 9H1.33594" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M5.66927 5L7.0026 6.33333C7.3708 6.70153 7.3708 7.29847 7.0026 7.66667C6.63442 8.03487 6.03746 8.03487 5.66927 7.66667L4.66927 6.66667C4.09548 7.24047 3.18708 7.305 2.5379 6.81813L2.33594 6.66667" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M3.33594 7.33464V10.3346C3.33594 11.5917 3.33594 12.2202 3.72646 12.6108C4.11698 13.0013 4.74552 13.0013 6.0026 13.0013H12.0026C13.2597 13.0013 13.8882 13.0013 14.2787 12.6108C14.6693 12.2202 14.6693 11.5917 14.6693 10.3346V8.33464C14.6693 7.07757 14.6693 6.44902 14.2787 6.0585C13.8882 5.66797 13.2597 5.66797 12.0026 5.66797H6.33594" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M10.1693 9.33464C10.1693 9.97897 9.64694 10.5013 9.0026 10.5013C8.35827 10.5013 7.83594 9.97897 7.83594 9.33464C7.83594 8.6903 8.35827 8.16797 9.0026 8.16797C9.64694 8.16797 10.1693 8.6903 10.1693 9.33464Z" stroke="white" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>

                            Collect Commitment
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDownloadLetter('commission')}
                            disabled={isDownloadingLetter}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M5.33594 11.332H10.6693" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M5.33594 8.66797H8.0026" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M8.66406 1.66536V1.9987C8.66406 3.88432 8.66406 4.82712 9.24986 5.41291C9.83566 5.9987 10.7785 5.9987 12.6641 5.9987H12.9974M13.3307 7.1033V9.33203C13.3307 11.8462 13.3307 13.1033 12.5497 13.8843C11.7687 14.6654 10.5115 14.6654 7.9974 14.6654C5.48324 14.6654 4.22616 14.6654 3.44511 13.8843C2.66406 13.1033 2.66406 11.8462 2.66406 9.33203V6.30259C2.66406 4.13924 2.66406 3.05757 3.25478 2.32492C3.37412 2.1769 3.50894 2.04208 3.65695 1.92274C4.3896 1.33203 5.47128 1.33203 7.6346 1.33203C8.105 1.33203 8.34013 1.33203 8.55553 1.40804C8.60033 1.42384 8.6442 1.44203 8.68706 1.46253C8.89313 1.56106 9.0594 1.72736 9.392 2.05995L12.5497 5.21765C12.9351 5.60302 13.1277 5.79571 13.2293 6.04074C13.3307 6.28576 13.3307 6.55827 13.3307 7.1033Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>

                            Download Commission Letter
                          </button>
                          <button
                            type="button"
                            onClick={handlePaymentInvoice}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M2.66406 12.4292V5.3682C2.66406 3.46553 2.66406 2.5142 3.24985 1.92312C3.83564 1.33203 4.77844 1.33203 6.66406 1.33203H9.33073C11.2163 1.33203 12.1591 1.33203 12.7449 1.92312C13.3307 2.5142 13.3307 3.46553 13.3307 5.3682V12.4292C13.3307 13.437 13.3307 13.9409 13.0227 14.1392C12.5195 14.4634 11.7415 13.7836 11.3501 13.5369C11.0268 13.333 10.8652 13.231 10.6857 13.2252C10.4919 13.2188 10.3273 13.3166 9.978 13.5369L8.70406 14.3403C8.3604 14.557 8.1886 14.6654 7.9974 14.6654C7.8062 14.6654 7.6344 14.557 7.29073 14.3403L6.01682 13.5369C5.6935 13.333 5.53184 13.231 5.35242 13.2252C5.15854 13.2188 4.99402 13.3166 4.64464 13.5369C4.25336 13.7836 3.47531 14.4634 2.97203 14.1392C2.66406 13.9409 2.66406 13.437 2.66406 12.4292Z" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M7.33594 7.33203H5.33594" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M9.33594 4.66797H5.33594" stroke="#686868" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>

                            Payment Invoice
                          </button>
                        </>
                      ) : null}

                      {showOrgPendingCommitmentActions ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setIsPaymentModalOpen(true)}
                            className={PRIMARY_ACTION_CLASS}
                          >
                            Initiate Commitment Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownloadLetter('commitment')}
                            disabled={isDownloadingLetter}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <Download className="h-4 w-4" />
                            Commitment Letter
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSendReminder()}
                            disabled={isSendingReminder}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <Bell className="h-4 w-4" />
                            {isSendingReminder ? 'Sending…' : 'Send Reminder'}
                          </button>
                        </>
                      ) : null}

                      {showActiveLetterAction && isAgent ? (
                        <button
                          type="button"
                          onClick={() => void handleDownloadLetter('commission')}
                          disabled={isDownloadingLetter}
                          className={OUTLINE_ACTION_CLASS}
                        >
                          <Download className="h-4 w-4" />
                          Commission Letter
                        </button>
                      ) : null}

                      {!showOrgPendingCommitmentActions && !showActiveLetterAction && showDefaultActions ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSendReminder()}
                            disabled={isSendingReminder}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <Bell className="h-4 w-4" />
                            {isSendingReminder ? 'Sending…' : 'Send Reminder'}
                          </button>
                          <button
                            type="button"
                            onClick={handleEscalateCase}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M3.34961 14C3.36224 12.8429 3.36212 11.7027 3.35741 10.6139M3.35741 10.6139C3.34168 6.97427 3.27485 3.9079 3.46284 2.69514C3.70707 1.11959 6.26168 2.55329 9.31321 3.73228L10.6882 4.32486C11.7002 4.761 13.1455 5.53568 12.5105 6.44056C12.2489 6.81333 11.7063 7.23973 10.7047 7.71133L3.35741 10.6139Z"
                                stroke="#686868"
                                strokeWidth="0.866667"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            Escalate Case
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="border-t border-[#efeff3] px-[24px] py-[20px]">
                    <div
                      className={`grid gap-4 sm:grid-cols-2 ${isAgentStatusDetail ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
                        }`}
                    >
                      <div>
                        <p className="text-[12px] text-[#9ca3af]">Type</p>
                        <p className="text-[14px] font-medium text-[#1e1e1e]">
                          {detail.subscriber.type || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[12px] text-[#9ca3af]">Agent</p>
                        <p className="text-[14px] font-medium text-[#1e1e1e]">
                          {detail.subscriber.agent || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[12px] text-[#9ca3af]">Location</p>
                        <p className="text-[14px] font-medium text-[#1e1e1e]">
                          {detail.subscriber.location || '—'}
                        </p>
                      </div>
                      {isOrgPendingApproval ? (
                        <div>
                          <p className='text-[12px] text-[#9ca3af]'>Enrollment Date</p>
                          <p className='text-[14px] font-medium text-[#1e1e1e]'>
                            {formatInputFinancingDate(detail.subscriber.enrollmentDate)}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Package</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">{packageName}</p>
                        </div>
                      )}
                      {isAgentStatusDetail ? (
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Warehouse Assigned</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            {detail.subscriber.warehouseAssigned || '—'}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </>
              )}
            </section>

            {detailSectionContent}
          </div>
        ) : null}
      </div>

      <InitiateCommitmentPaymentModal
        isOpen={isPaymentModalOpen}
        businessCode={businessCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        totalCommitmentRequired={detail?.financingSnapshot.commitmentAmountRequired ?? 0}
        amountPaidSoFar={detail?.financingSnapshot.commitmentPaid ?? 0}
        outstandingBalance={detail?.financingSnapshot.commitmentOutstandingBalance ?? 0}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={() => void loadDetail()}
      />

      <RejectSubscriptionModal
        isOpen={isRejectModalOpen}
        subscriberName={subscriberName}
        isSubmitting={isApprovingOrRejecting}
        onCancel={() => setIsRejectModalOpen(false)}
        onConfirm={(rejectionReason) => void handleReject(rejectionReason)}
      />

      <ReleaseInputPackageModal
        isOpen={isReleaseModalOpen}
        businessCode={businessCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        subscriber={detail?.subscriber}
        packageData={detail?.package ?? undefined}
        financingSnapshot={detail?.financingSnapshot}
        onClose={() => setIsReleaseModalOpen(false)}
        onSuccess={() => void navigate(getListPath())}
      />
    </div>
  );
};

export default InputFinancingSubscriberDetailPage;
