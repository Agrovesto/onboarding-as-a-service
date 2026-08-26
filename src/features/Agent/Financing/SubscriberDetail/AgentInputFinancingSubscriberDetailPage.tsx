import { Bell, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import UploadCommissionLetterModal from '../components/UploadCommissionLetterModal';

import AgentActiveHeaderActions from './components/AgentActiveHeaderActions';
import AgentPendingDisbursementHeader from './components/AgentPendingDisbursementHeader';
import AgentSubscriberDetailTabContent, {
  type AgentSubscriberDetailTabId,
} from './components/AgentSubscriberDetailTabContent';
import { useAgentInputReleasedActions } from './hooks/useAgentInputReleasedActions';
import AgentRejectedApplicationSummary from './tabs/AgentRejectedApplicationSummary';

import EscalateCaseModal from '@/features/shared/InputFinancing/components/EscalateCaseModal';
import InitiateCommitmentPaymentModal from '@/features/shared/InputFinancing/components/InitiateCommitmentPaymentModal';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import PendingCommitmentMoreMenu from '@/features/shared/InputFinancing/components/PendingCommitmentMoreMenu';
import RecordRepaymentModal from '@/features/shared/InputFinancing/components/RecordRepaymentModal';
import ReleaseInputPackageModal from '@/features/shared/InputFinancing/components/ReleaseInputPackageModal';
import RequestInputReleaseModal from '@/features/shared/InputFinancing/components/RequestInputReleaseModal';
import SendRepaymentReminderModal from '@/features/shared/InputFinancing/components/SendRepaymentReminderModal';
import {
  InputFinancingProvider,
  useInputFinancingContext,
} from '@/features/shared/InputFinancing/config/InputFinancingContext';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import { useGetSubscribersScopedParams } from '@/features/shared/InputFinancing/hooks/useInputFinancingScopedParams';
import { useRepaymentLedger } from '@/features/shared/InputFinancing/hooks/useRepaymentLedger';
import { useRepaymentSchedule } from '@/features/shared/InputFinancing/hooks/useRepaymentSchedule';
import { downloadInputFinancingLetter } from '@/features/shared/InputFinancing/utils/downloadInputFinancingLetter';
import {
  formatInputFinancingDate,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import {
  sendCommitmentReminderForInputFinancing,
  getSubscriptionDetailForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { SubscriberType } from '@/utils/functions/Enums';
import { getApiErrorMessage, getSucceededFalseApiMessage } from '@/utils/getApiErrorMessage';

type SubscriberDetailTabId = AgentSubscriberDetailTabId;

const DEFAULT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-snapshot', label: 'Financing Snapshot' },
  { id: 'repayment-history', label: 'Repayment History' },
];

// this is the detail tabs that are used to display the pending approval details
const AGENT_PENDING_APPROVAL_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
];

// this is the detail tabs that are used to display the pending commitment details
const AGENT_PENDING_COMMITMENT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
  { id: 'documents', label: 'Documents' },
];

// this is the detail tabs that are used to display the commitment paid details
const AGENT_COMMITMENT_PAID_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
  { id: 'payment-history', label: 'Payment History' },
  { id: 'documents', label: 'Documents' },
];

const AGENT_PENDING_DISBURSEMENT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary', label: 'Financing Summary' },
  { id: 'repayment-schedule', label: 'Repayment Schedule' },
  { id: 'repayment-ledger', label: 'Repayment Ledger' },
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

/**
 * Agent POV subscriber detail content. Expects an ancestor InputFinancingProvider with pov="agent".
 */
const AgentInputFinancingSubscriberDetailContent: React.FC = () => {
  const { subscriptionId: subscriptionIdParam } = useParams<{ subscriptionId: string }>();
  const scopedParams = useGetSubscribersScopedParams();
  const businessCode = scopedParams?.businessCode ?? '';
  const organizationCode = scopedParams?.organizationCode ?? '';
  const { getListPath } = useInputFinancingContext();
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
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState<boolean>(false);
  const [isUploadLetterModalOpen, setIsUploadLetterModalOpen] = useState<boolean>(false);
  const [documentsRefreshKey, setDocumentsRefreshKey] = useState<number>(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState<boolean>(false);
  const [isRequestReleaseModalOpen, setIsRequestReleaseModalOpen] = useState<boolean>(false);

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
      viewType === SubscriberType.PENDING_APPROVAL || statusTab === 'pending-approval',
    [viewType, statusTab],
  );

  const isAgentPendingCommitment = useMemo(
    (): boolean =>
      viewType === SubscriberType.PENDING_COMMITMENT || statusTab === 'pending-commitment',
    [viewType, statusTab],
  );

  const isAgentCommitmentPaid = useMemo(
    (): boolean =>
      viewType === SubscriberType.COMMITMENT_PAID || statusTab === 'commitment-paid',
    [viewType, statusTab],
  );

  const isAgentPendingDisbursement = useMemo(
    (): boolean =>
      viewType === SubscriberType.PENDING_DISBURSEMENT ||
      statusTab === 'pending-disbursement',
    [viewType, statusTab],
  );

  const isAgentRejected = useMemo(
    (): boolean =>
      viewType === SubscriberType.REJECTED || statusTab === 'rejected',
    [viewType, statusTab],
  );

  const isAgentCompleted = useMemo(
    (): boolean =>
      viewType === SubscriberType.COMPLETED || statusTab === 'completed',
    [viewType, statusTab],
  );

  const isAgentInputReleased = useMemo(
    (): boolean =>
      viewType === SubscriberType.INPUT_RELEASED || statusTab === 'input-released',
    [viewType, statusTab],
  );

  const {
    isReminderModalOpen,
    openReminderModal,
    closeReminderModal,
    isRecordRepaymentModalOpen,
    openRecordRepaymentModal,
    closeRecordRepaymentModal,
    isEscalateModalOpen,
    openEscalateModal,
    closeEscalateModal,
  } = useAgentInputReleasedActions();

  const isAgentStatusDetail =
    isAgentPendingApproval ||
    isAgentPendingCommitment ||
    isAgentCommitmentPaid ||
    isAgentPendingDisbursement ||
    isAgentRejected ||
    isAgentCompleted;

  const {
    schedule: repaymentSchedule,
    loading: repaymentScheduleLoading,
    error: repaymentScheduleError,
  } = useRepaymentSchedule(subscriptionId, isAgentPendingDisbursement);

  const {
    ledger: repaymentLedger,
    loading: repaymentLedgerLoading,
    error: repaymentLedgerError,
    pageNumber: repaymentLedgerPage,
    totalPages: repaymentLedgerTotalPages,
    setPageNumber: setRepaymentLedgerPage,
  } = useRepaymentLedger(
    subscriptionId,
    isAgentPendingDisbursement && activeTab === 'repayment-ledger',
  );

  const detailTabs = useMemo(() => {
    if (isAgentPendingApproval) return AGENT_PENDING_APPROVAL_DETAIL_TABS;
    if (isAgentPendingCommitment) return AGENT_PENDING_COMMITMENT_DETAIL_TABS;
    if (isAgentCommitmentPaid) return AGENT_COMMITMENT_PAID_DETAIL_TABS;
    if (isAgentPendingDisbursement) return AGENT_PENDING_DISBURSEMENT_DETAIL_TABS;
    if (isAgentCompleted) return AGENT_COMPLETED_DETAIL_TABS;
    return DEFAULT_DETAIL_TABS;
  }, [
    isAgentPendingApproval,
    isAgentPendingCommitment,
    isAgentCommitmentPaid,
    isAgentPendingDisbursement,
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

  const repaymentDueDate = useMemo((): string => {
    const pendingInstallment = repaymentSchedule.find((item) => item.outstandingAmount > 0);
    const targetInstallment =
      pendingInstallment ?? repaymentSchedule[repaymentSchedule.length - 1];
    if (targetInstallment?.dueDate == null || targetInstallment.dueDate.trim() === '') {
      return '—';
    }
    return formatInputFinancingDate(targetInstallment.dueDate);
  }, [repaymentSchedule]);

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
    if (
      !scopedParams ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      setDetail(null);
      setLoading(false);
      setError('Invalid subscription.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await getSubscriptionDetailForInputFinancing(
        scopedParams,
        subscriptionId,
        viewType,
      );
      if (!response.succeeded) {
        setDetail(null);
        setError(
          getSucceededFalseApiMessage(response, 'Unable to load subscription detail.'),
        );
        return;
      }
      // Agrovesto-003 (and similar) may return a role string[] in `data` with succeeded:false,
      // but also guard if an unexpected array slips through on a succeeded response.
      if (response.data == null || Array.isArray(response.data)) {
        setDetail(null);
        setError(
          getSucceededFalseApiMessage(response, 'Unable to load subscription detail.'),
        );
        return;
      }
      setDetail(response.data);
    } catch (fetchError) {
      console.error('Failed to fetch subscription detail', fetchError);
      setDetail(null);
      setError(getApiErrorMessage(fetchError, 'Unable to load subscription detail.'));
    } finally {
      setLoading(false);
    }
  }, [scopedParams, subscriptionId, viewType]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    setActiveTab(detailTabs[0]?.id ?? 'financing-snapshot');
  }, [detailTabs]);

  const handleSendReminder = useCallback(async (): Promise<void> => {
    if (!scopedParams || !Number.isFinite(subscriptionId) || subscriptionId <= 0) {
      return;
    }
    if (isSendingReminder) return;

    setIsSendingReminder(true);
    try {
      const response = await sendCommitmentReminderForInputFinancing(
        scopedParams,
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
  }, [scopedParams, isSendingReminder, subscriptionId]);

  // this is the function that is used to download the commission letter
  const handleDownloadLetter = useCallback(
    async (letterType: 'commitment' | 'commission'): Promise<void> => {
      if (!scopedParams || !Number.isFinite(subscriptionId) || subscriptionId <= 0) {
        return;
      }
      if (isDownloadingLetter) return;

      setIsDownloadingLetter(true);
      try {
        await downloadInputFinancingLetter({
          ...scopedParams,
          subscriptionId,
          letterType,
        });
        toast.success('Letter downloaded.');
      } catch (downloadError) {

        toast.error(
          downloadError instanceof Error ? downloadError.message : 'Failed to download letter.',
        );
      } finally {
        setIsDownloadingLetter(false);
      }
    },
    [scopedParams, isDownloadingLetter, subscriptionId],
  );

  const handleEscalateCase = useCallback((): void => {
    toast('Escalate case is not available yet.');
  }, []);

  const handlePaymentInvoice = useCallback(async (): Promise<void> => {
    if (!scopedParams || !Number.isFinite(subscriptionId) || subscriptionId <= 0) {
      return;
    }
    if (isDownloadingInvoice) return;

    setIsDownloadingInvoice(true);
    try {
      await downloadInputFinancingLetter({
        ...scopedParams,
        subscriptionId,
        letterType: 'payment-receipt',
      });
      toast.success('Payment invoice downloaded.');
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error
          ? downloadError.message
          : 'Failed to download payment invoice.',
      );
    } finally {
      setIsDownloadingInvoice(false);
    }
  }, [scopedParams, isDownloadingInvoice, subscriptionId]);

  const handleUploadCommissionLetter = useCallback((): void => {
    setIsUploadLetterModalOpen(true);
  }, []);

  const handleReleaseInputs = useCallback((): void => {
    if (!subscriberUserId) {
      toast.error('Missing subscriber identifier. Please return to the subscribers list and try again.');
      return;
    }
    setIsReleaseModalOpen(true);
  }, [subscriberUserId]);

  const handleRequestInputRelease = useCallback((): void => {
    if (!subscriberUserId) {
      toast.error('Missing subscriber identifier. Please return to the subscribers list and try again.');
      return;
    }
    setIsRequestReleaseModalOpen(true);
  }, [subscriberUserId]);

  const showActiveLetterAction =
    !isAgentPendingApproval &&
    !isAgentPendingCommitment &&
    !isAgentCommitmentPaid &&
    !isAgentPendingDisbursement &&
    (viewType === SubscriberType.ACTIVE || statusTab === 'active');
  const showDefaultActions =
    !isAgentRejected &&
    !isAgentCompleted &&
    !isAgentPendingApproval &&
    !isAgentPendingCommitment &&
    !isAgentCommitmentPaid &&
    !isAgentPendingDisbursement &&
    !isAgentInputReleased &&
    !showActiveLetterAction;

  // this is the detail section content that is used to display the detail tabs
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

    return (
      <section className=" bg-white">
        <div className="pt-4">
          <InputFinancingTabBar
            items={detailTabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            variant="secondary"
          />
        </div>
        <AgentSubscriberDetailTabContent
          activeTab={activeTab}
          detail={detail}
          businessCode={businessCode ?? ''}
          organizationCode={organizationCode}
          subscriptionId={subscriptionId}
          documentsRefreshKey={documentsRefreshKey}
          isAgentCommitmentPaid={isAgentCommitmentPaid}
          isAgentCompleted={isAgentCompleted}
          isAgentPendingDisbursement={isAgentPendingDisbursement}
          repaymentSchedule={repaymentSchedule}
          repaymentScheduleLoading={repaymentScheduleLoading}
          repaymentScheduleError={repaymentScheduleError}
          repaymentLedger={repaymentLedger}
          repaymentLedgerLoading={repaymentLedgerLoading}
          repaymentLedgerError={repaymentLedgerError}
          repaymentLedgerPage={repaymentLedgerPage}
          repaymentLedgerTotalPages={repaymentLedgerTotalPages}
          onRepaymentLedgerPageChange={setRepaymentLedgerPage}
        />
      </section>
    );
  }, [
    activeTab,
    businessCode,
    detail,
    detailTabs,
    documentsRefreshKey,
    isAgentCommitmentPaid,
    isAgentCompleted,
    isAgentPendingDisbursement,
    isAgentRejected,
    organizationCode,
    packageName,
    repaymentLedger,
    repaymentLedgerError,
    repaymentLedgerLoading,
    repaymentLedgerPage,
    repaymentLedgerTotalPages,
    repaymentSchedule,
    repaymentScheduleError,
    repaymentScheduleLoading,
    setRepaymentLedgerPage,
    subscriptionId,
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

      <div className="p-0">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868] px-4">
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
          <div className="flex flex-col gap-4" >
            <section className="m-4 rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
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

              {!isAgentRejected && !isAgentCompleted && !isAgentPendingDisbursement && (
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
                      {isAgentCommitmentPaid ? (
                        <>
                          <button
                            type="button"
                            onClick={handleRequestInputRelease}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            Request for Input Release
                          </button>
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
                        </>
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

                          <PendingCommitmentMoreMenu
                            isDownloadingLetter={isDownloadingLetter}
                            isDownloadingInvoice={isDownloadingInvoice}
                            onUploadCommissionLetter={handleUploadCommissionLetter}
                            onDownloadCommissionLetter={() => void handleDownloadLetter('commission')}
                            onPaymentInvoice={() => void handlePaymentInvoice()}
                          />
                        </>
                      ) : null}

                      {showActiveLetterAction ? (
                        <AgentActiveHeaderActions
                          isDownloadingLetter={isDownloadingLetter}
                          onDownloadCommissionLetter={() => void handleDownloadLetter('commission')}
                          onSendReminder={openReminderModal}
                          onEscalateCase={openEscalateModal}
                          outlineActionClassName={OUTLINE_ACTION_CLASS}
                        />
                      ) : null}

                      {isAgentInputReleased ? (
                        <>
                          <button
                            type="button"
                            onClick={openReminderModal}
                            className={OUTLINE_ACTION_CLASS}
                          >
                            <Bell className="h-4 w-4" />
                            Send Reminder
                          </button>
                          <button
                            type="button"
                            onClick={openRecordRepaymentModal}
                            className={PRIMARY_ACTION_CLASS}
                          >
                            Record Repayment
                          </button>
                        </>
                      ) : null}

                      {showDefaultActions ? (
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
                      <div>
                        <p className="text-[12px] text-[#9ca3af]">Package</p>
                        <p className="text-[14px] font-medium text-[#1e1e1e]">{packageName}</p>
                      </div>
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

              {isAgentPendingDisbursement && detail ? (
                <AgentPendingDisbursementHeader
                  subscriberName={subscriberName}
                  type={detail.subscriber.type || '—'}
                  agent={detail.subscriber.agent || '—'}
                  packageName={packageName}
                  releaseDate={releaseDate}
                  dueDate={repaymentDueDate}
                  onReleaseInput={handleReleaseInputs}
                />
              ) : null}
            </section>

            {/* this is the detail section content that is used to display the detail tabs */}
            {detailSectionContent}
          </div>
        ) : null}
      </div>

      <InitiateCommitmentPaymentModal
        isOpen={isPaymentModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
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

      <RequestInputReleaseModal
        isOpen={isRequestReleaseModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        packageValue={detail?.package?.totalValue ?? detail?.financingSnapshot.totalFinancedValue ?? 0}
        commitmentPaid={detail?.financingSnapshot.commitmentPaid ?? 0}
        commitmentRequired={detail?.financingSnapshot.commitmentAmountRequired ?? 0}
        onClose={() => setIsRequestReleaseModalOpen(false)}
        onSuccess={() => void loadDetail()}
      />

      <ReleaseInputPackageModal
        isOpen={isReleaseModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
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

      <UploadCommissionLetterModal
        isOpen={isUploadLetterModalOpen}
        businessCode={businessCode ?? ''}
        organizationCode={organizationCode}
        subscriptionId={subscriptionId}
        onClose={() => setIsUploadLetterModalOpen(false)}
        onSuccess={() => setDocumentsRefreshKey((previous) => previous + 1)}
      />

      <SendRepaymentReminderModal
        isOpen={isReminderModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
        subscriptionId={subscriptionId}
        onClose={closeReminderModal}
      />

      <EscalateCaseModal isOpen={isEscalateModalOpen} onClose={closeEscalateModal} />

      <RecordRepaymentModal
        isOpen={isRecordRepaymentModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode === '' ? null : organizationCode}
        subscriptionId={subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        outstandingBalance={detail?.financingSnapshot.totalRepaymentBalance ?? 0}
        onClose={closeRecordRepaymentModal}
        onSuccess={() => void loadDetail()}
      />
    </div>
  );
};

/**
 * Agent route entry for input financing subscriber detail.
 * Wraps content with InputFinancingProvider (pov="agent").
 */
const AgentInputFinancingSubscriberDetailPage: React.FC = () => (
  <InputFinancingProvider pov="agent">
    <AgentInputFinancingSubscriberDetailContent />
  </InputFinancingProvider>
);

export default AgentInputFinancingSubscriberDetailPage;
