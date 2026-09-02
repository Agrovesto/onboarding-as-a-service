import { Download, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';


import UploadCommissionLetterModal from '../components/UploadCommissionLetterModal';

import FarmerCompletedLedgerHistoryTab from './tabs/FarmerCompletedLedgerHistoryTab';
import FarmerCompletedRepaymentBreakdownTab from './tabs/FarmerCompletedRepaymentBreakdownTab';
import FarmerRejectedApplicationSummary from './tabs/FarmerRejectedApplicationSummary';
import FarmerSubscriptionDocumentsTab from './tabs/FarmerSubscriptionDocumentsTab';
import PackageInputsBreakdownTab from './tabs/PackageInputsBreakdownTab';

import { BoxIcon, Payment02Icon } from '@/components/iconSvgs';
import FinancingSummaryGrid, { type SummaryFieldData } from '@/features/shared/InputFinancing/components/FinancingSummaryGrid';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import RequestInputReleaseModal from '@/features/shared/InputFinancing/components/RequestInputReleaseModal';
import SelfPayModal, { type SelfPayMode } from '@/features/shared/InputFinancing/components/SelfPayModal';
import {
  InputFinancingProvider,
  useInputFinancingContext,
} from '@/features/shared/InputFinancing/config/InputFinancingContext';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import { useRepaymentSchedule } from '@/features/shared/InputFinancing/hooks/useRepaymentSchedule';
import FinancingSnapshotTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/FinancingSnapshotTab';
import RepaymentHistoryTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentHistoryTab';
import RepaymentScheduleTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentScheduleTab';
import { downloadInputFinancingLetter } from '@/features/shared/InputFinancing/utils/downloadInputFinancingLetter';
import {
  formatEquityPercent,
  formatInputFinancingCurrency,
  formatInputFinancingDate,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import {sharedApis} from '@/services/shared';
import type {GetSubscriptionDetailForInputFinancingResponse} from '@/services/shared/type';
import { selectActiveOrganizationCode, selectCurrentLoggedInUserRole, selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { SubscriberType } from '@/utils/functions/Enums';

type SubscriberDetailTabId =
  | 'financing-snapshot'
  | 'repayment-history'
  | 'payment-history'
  | 'financing-summary'
  | 'financing-summary-pending-approval'
  | 'financing-summary-pending-commitment'
  | 'financing-summary-commitment-paid'
  | 'financing-summary-completed'
  | 'financing-summary-active'
  | 'financing-summary-input-released'
  | 'package-inputs'
  | 'repayment-breakdown'
  | 'full-ledger-history'
  | 'repayment-schedule'
  | 'delivery-info'
  | 'documents';

const DEFAULT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-snapshot', label: 'Financing Snapshot' },
  { id: 'repayment-history', label: 'Repayment History' },
];

const FARMER_ACTIVE_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-active', label: 'Financing Summary' },
  { id: 'repayment-schedule', label: 'Payment Schedule' },
  { id: 'repayment-history', label: 'Repayment History' },
  { id: 'documents', label: 'Documents' },
];

// this is the detail tabs that are used to display the input released details
// (farmer-side equivalent of "Active" once inputs have been delivered — see
// image3 right: Financing Summary, Delivery Info, Package Input, Payment
// Schedule, Payment History).
const FARMER_INPUT_RELEASED_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-input-released', label: 'Financing Summary' },
  { id: 'delivery-info', label: 'Delivery Info' },
  { id: 'package-inputs', label: 'Package Input' },
  { id: 'repayment-schedule', label: 'Payment Schedule' },
  { id: 'payment-history', label: 'Payment History' },
];

// this is the detail tabs that are used to display the pending approval details
const FARMER_PENDING_APPROVAL_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-pending-approval', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
];

// this is the detail tabs that are used to display the pending commitment details
const FARMER_PENDING_COMMITMENT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-pending-commitment', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs' },
  { id: 'documents', label: 'Documents' },
];

// this is the detail tabs that are used to display the commitment paid details
const FARMER_COMMITMENT_PAID_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-commitment-paid', label: 'Financing Summary' },
  { id: 'package-inputs', label: 'Package Inputs' },
  { id: 'payment-history', label: 'Payment History' },
  { id: 'documents', label: 'Documents' },
];

// this is the detail tabs that are used to display the completed details
const FARMER_COMPLETED_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-summary-completed', label: 'Financing Summary' },
  { id: 'repayment-breakdown', label: 'Repayment Breakdown' },
  { id: 'full-ledger-history', label: 'Full Ledger History' },
  { id: 'documents', label: 'Documents' },
];

// this is the detail tabs that are used to display the rejected details.
// Currently unused by detailSectionContent (which renders
// FarmerRejectedApplicationSummary directly for rejected subs instead of a
// tab bar), but kept here so detailTabs resolves correctly for isSubRejected
// rather than silently falling through to DEFAULT_DETAIL_TABS.
const FARMER_REJECTED_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-snapshot', label: 'Financing Snapshot' },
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

interface SubscriberNameIconProps {
  packageName: string;
}

const SubscriberNameIcon: React.FC<SubscriberNameIconProps> = ({ packageName }) => {
  return (
    <div className="flex gap-4 flex-row sm:items-center">
      <BoxIcon className="h-16 w-16 rounded-full bg-[#EFEFF3] p-5" />
      <div>
        <p className="text-[13px] text-[#9ca3af]">Package ID</p>
        <h1 className="text-[16px] font-medium text-[#1e1e1e]">{packageName}</h1>
      </div>
    </div>
  );
};
/**
 * Agent POV subscriber detail content. Expects an ancestor InputFinancingProvider with pov="agent".
 */
const FarmerInputFinancingSubscriberDetailContent: React.FC = () => {
  const { subscriptionId: subscriptionIdParam } = useParams<{ subscriptionId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const effectiveBusinessCode = businessCode ?? import.meta.env.VITE_BSCD ?? '';
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);
  const currentUser = useAppSelector(selectUser);
  const { getListPath } = useInputFinancingContext();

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
  const [isDownloadingLetter, setIsDownloadingLetter] = useState<boolean>(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState<boolean>(false);
  const [isUploadLetterModalOpen, setIsUploadLetterModalOpen] = useState<boolean>(false);
  const [documentsRefreshKey, setDocumentsRefreshKey] = useState<number>(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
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

  const isSubPendingApproval = useMemo(
    (): boolean =>
      viewType === SubscriberType.PENDING_APPROVAL || statusTab === 'pending-approval',
    [viewType, statusTab],
  );

  const isSubPendingCommitment = useMemo(
    (): boolean =>
      viewType === SubscriberType.PENDING_COMMITMENT || statusTab === 'pending-commitment',
    [viewType, statusTab],
  );

  const isSubCommitmentPaid = useMemo(
    (): boolean =>
      viewType === SubscriberType.COMMITMENT_PAID || statusTab === 'commitment-paid',
    [viewType, statusTab],
  );

  const isSubRejected = useMemo(
    (): boolean =>
      viewType === SubscriberType.REJECTED || statusTab === 'rejected',
    [viewType, statusTab],
  );

  const isSubCompleted = useMemo(
    (): boolean =>
      viewType === SubscriberType.COMPLETED || statusTab === 'completed',
    [viewType, statusTab],
  );

  const isSubActive = useMemo(
    (): boolean =>
      viewType === SubscriberType.ACTIVE || statusTab === 'active',
    [viewType, statusTab],
  );

  const isSubInputReleased = useMemo(
    (): boolean =>
      viewType === SubscriberType.INPUT_RELEASED || statusTab === 'input-released',
    [viewType, statusTab],
  );

  const isSubStatusDetail =
    isSubPendingApproval ||
    isSubPendingCommitment ||
    isSubCommitmentPaid ||
    isSubRejected ||
    isSubActive ||
    isSubInputReleased ||
    isSubCompleted;

  const detailTabs = useMemo(() => {
    if (isSubPendingApproval) return FARMER_PENDING_APPROVAL_DETAIL_TABS;
    if (isSubPendingCommitment) return FARMER_PENDING_COMMITMENT_DETAIL_TABS;
    if (isSubCommitmentPaid) return FARMER_COMMITMENT_PAID_DETAIL_TABS;
    if (isSubCompleted) return FARMER_COMPLETED_DETAIL_TABS;
    if (isSubInputReleased) return FARMER_INPUT_RELEASED_DETAIL_TABS;
    if (isSubActive) return FARMER_ACTIVE_DETAIL_TABS;
    if (isSubRejected) return FARMER_REJECTED_DETAIL_TABS;
    return DEFAULT_DETAIL_TABS;
  }, [
    isSubPendingApproval,
    isSubPendingCommitment,
    isSubCommitmentPaid,
    isSubCompleted,
    isSubInputReleased,
    isSubActive,
    isSubRejected,
  ]);

  const selfPayMode: SelfPayMode = isSubPendingCommitment ? 'commitment' : 'repayment';

  const selfPaySuggestedAmount = isSubPendingCommitment
    ? (detail?.financingSnapshot.commitmentOutstandingBalance ?? 0)
    : // TODO: once the repayment-schedule shape is confirmed, default this to the *next due*
      // installment instead of the full outstanding balance.
      (detail?.financingSnapshot.commitmentOutstandingBalance ?? 0);

  const selfPayMaxAmount = isSubPendingCommitment
    ? (detail?.financingSnapshot.commitmentAmountRequired ?? undefined)
    : (detail?.financingSnapshot.totalRepaymentBalance ?? undefined);

  const selfPaySubscriptionId = useMemo((): number | null => {
    const normalizeSubscriptionId = (value: number | undefined): number | null => {
      if (value == null || !Number.isFinite(value) || value <= 0) return null;
      return value;
    };
    return normalizeSubscriptionId(detail?.subscriptionId) ?? normalizeSubscriptionId(subscriptionId);
  }, [detail?.subscriptionId, subscriptionId]);

  const {
    schedule: repaymentSchedule,
    loading: repaymentScheduleLoading,
    error: repaymentScheduleError,
  } = useRepaymentSchedule(subscriptionId, isSubActive);

  const subscriberName = detail?.subscriber.name ?? locationState.subscriberName ?? '—';
  const subscriberUserId =
    locationState.subscriberUserId ??
    detail?.subscriber.userId ??
    currentUser?.id ??
    '';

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


  const listPath = getListPath();

  const loadDetail = useCallback(async (): Promise<void> => {
    if (
      !effectiveBusinessCode ||
      !organizationCode ||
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
      const response = await sharedApis.getSubscriptionDetailForInputFinancing(
        { businessCode: effectiveBusinessCode, organizationCode, 'activeRole': 'farmer' },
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
  }, [effectiveBusinessCode, organizationCode, subscriptionId, viewType]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    setActiveTab(detailTabs[0]?.id ?? 'financing-snapshot');
  }, [detailTabs]);

  // this is the function that is used to download the commission letter
  const handleDownloadLetter = useCallback(
    async (letterType: 'commitment' | 'commission'): Promise<void> => {
      if (
        !businessCode ||
        !organizationCode ||
        !Number.isFinite(subscriptionId) ||
        subscriptionId <= 0
      ) {
        return;
      }
      if (isDownloadingLetter) return;

      setIsDownloadingLetter(true);
      try {
        await downloadInputFinancingLetter({
          businessCode,
          organizationCode,
          currentLoggedInUserRole,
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
    [businessCode, organizationCode, currentLoggedInUserRole, isDownloadingLetter, subscriptionId],
  );

  const handlePaymentInvoice = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return;
    }
    if (isDownloadingInvoice) return;

    setIsDownloadingInvoice(true);
    try {
      await downloadInputFinancingLetter({
        businessCode,
        organizationCode,
        currentLoggedInUserRole,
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
  }, [businessCode, organizationCode, currentLoggedInUserRole, isDownloadingInvoice, subscriptionId]);


  /**
   * Builds the label/value fields for the financing summary grid based on the
   * subscriber's current status. Field names below are taken directly from
   * GetSubscriptionDetailForInputFinancingResponse['data'] — see comments where
   * a value had to be derived because the API doesn't return it directly.
 */
  const financingSummaryFields = useMemo((): SummaryFieldData[] => {
    if (detail == null) return [];

    const { package: pkg, financingSnapshot: snapshot, repaymentHistory, commitmentPaymentHistory } = detail;

    if (isSubCompleted) {
      // API has no explicit "installment count" or "on-time payments" field,
      // so these are derived from repaymentHistory length.
      return [
        { label: 'Total Repaid', value: formatInputFinancingCurrency(snapshot.totalRepaidAmount) },
        { label: 'Total Installments', value: String(repaymentHistory.length || 0) },
        { label: 'On-Time Payments', value: String(repaymentHistory.length || 0) },
      ];
    }

    if (isSubCommitmentPaid) {
      // Payment method comes from the most recent commitment payment record,
      // not from financingSnapshot.
      const lastCommitmentPayment = commitmentPaymentHistory[commitmentPaymentHistory.length - 1];
      return [
        { label: 'Required Commitment', value: formatInputFinancingCurrency(snapshot.commitmentAmountRequired) },
        { label: 'Amount Paid', value: formatInputFinancingCurrency(snapshot.commitmentPaid) },
        { label: 'Payment Method', value: lastCommitmentPayment.paymentMethod || '—' },
      ];
    }

    if (isSubPendingCommitment) {
      return [
        { label: 'Total Package Value', value: formatInputFinancingCurrency(pkg?.totalValue ?? 0) },
        { label: 'Required Commitment', value: formatInputFinancingCurrency(snapshot.commitmentAmountRequired) },
        { label: 'Amount Paid', value: formatInputFinancingCurrency(snapshot.commitmentPaid) },
        { label: 'Balance to Pay', value: formatInputFinancingCurrency(snapshot.commitmentOutstandingBalance) },
      ];
    }

    if (isSubInputReleased) {
      return [
        { label: 'Required Commitment', value: formatInputFinancingCurrency(snapshot.commitmentAmountRequired || 0) },
        { label: 'Amount Paid', value: formatInputFinancingCurrency(snapshot.commitmentPaid) },
        { label: 'Payment Method', value: repaymentHistory[0]?.paymentMethod || '—' },
      ];
    }

    if (isSubActive) {
      // API doesn't return a single "next installment amount"/"next due date" —
      // repaymentDaysLeft is the closest proxy ("Paid" or a countdown string).
      return [
        { label: 'Amount Repaid', value: formatInputFinancingCurrency(snapshot.totalRepaidAmount) },
        { label: 'Outstanding Balance', value: formatInputFinancingCurrency(snapshot.totalRepaymentBalance) },
        { label: 'Repayment Required', value: formatInputFinancingCurrency(snapshot.totalRepaymentRequired) },
        { label: 'Days Left', value: String(snapshot.repaymentDaysLeft || '—') },
      ];
    }

    if (isSubPendingApproval) {
      return [
        { label: 'Total Package Value', value: formatInputFinancingCurrency(pkg?.totalValue ?? 0) },
        {
          label: 'Commitment (Equity)',
          value: formatEquityPercent(
            pkg?.commitmentValue ?? 0,
            pkg ? (pkg.commitmentValue / pkg.totalValue) * 100 : 0,
          ),
        },
        { label: 'Repayment Value', value: formatInputFinancingCurrency(pkg?.repaymentValue ?? 0) },
        { label: 'Repayment Duration', value: pkg?.repaymentDuration ?? '—' },
      ];
    }

    // Fallback: agent-style summary for any other status.
    return [
      { label: 'Total Package Value', value: formatInputFinancingCurrency(pkg?.totalValue ?? 0) },
      {
        label: 'Commitment (Equity)',
        value: formatEquityPercent(
          pkg?.commitmentValue ?? 0,
          pkg ? (pkg.commitmentValue / pkg.totalValue) * 100 : 0,
        ),
      },
      { label: 'Repayment Value', value: formatInputFinancingCurrency(pkg?.repaymentValue ?? 0) },
      { label: 'Repayment Duration', value: pkg?.repaymentDuration ?? '—' },
      { label: 'Repayment Model', value: pkg?.repaymentModel ?? '—' },
      { label: 'Risk Category', value: pkg?.riskCategory ?? '—' },
    ];
  }, [detail, isSubCompleted, isSubCommitmentPaid, isSubPendingCommitment, isSubActive, isSubPendingApproval, isSubInputReleased]);

  // this is the tab content that is used to display the detail tabs
  const tabContent = useMemo(() => {
    if (detail == null) return null;
    switch (activeTab) {
      case 'financing-summary':
      case 'financing-summary-pending-approval':
      case 'financing-summary-pending-commitment':
      case 'financing-summary-commitment-paid':
      case 'financing-summary-completed':
      case 'financing-summary-input-released':
      case 'financing-summary-active':
        return <FinancingSummaryGrid fields={financingSummaryFields} />;
      case 'package-inputs':
        return <PackageInputsBreakdownTab inputBreakdown={detail.inputBreakdown} />;
      case 'repayment-breakdown':
        return (
          <FarmerCompletedRepaymentBreakdownTab
            repaymentBreakdown={detail.repaymentBreakdown}
          />
        );
      case 'full-ledger-history':
        return (
          <FarmerCompletedLedgerHistoryTab
            ledgerHistory={detail.ledgerHistory}
            repaymentHistory={detail.repaymentHistory}
          />
        );
      case 'financing-snapshot':
        return <FinancingSnapshotTab snapshot={detail.financingSnapshot} />;
      case 'repayment-schedule':
        return (
          <RepaymentScheduleTab
            viewerRole='farmer'
            schedule={repaymentSchedule}
            loading={repaymentScheduleLoading}
            error={repaymentScheduleError}
          />
        );
      case 'repayment-history':
        return <RepaymentHistoryTab repaymentHistory={detail.repaymentHistory} />;
      case 'payment-history':
        return (
          <RepaymentHistoryTab
            repaymentHistory={detail.commitmentPaymentHistory}
            emptyMessage="No payment history found."
          />
        );
      case 'documents':
        return (
          <FarmerSubscriptionDocumentsTab
            key={documentsRefreshKey}
            businessCode={businessCode ?? ''}
            organizationCode={organizationCode}
            subscriptionId={subscriptionId}
          />
        );
      default:
        return null;
    }
  }, [
    activeTab,
    businessCode,
    documentsRefreshKey,
    organizationCode,
    detail,
    financingSummaryFields,
    subscriptionId,
    repaymentSchedule,
    repaymentScheduleLoading,
    repaymentScheduleError,
  ]);
  // this is the detail section content that is used to display the detail tabs
  const detailSectionContent = useMemo((): React.ReactNode => {
    if (detail == null) return null;

    if (isSubRejected) {
      return (
        <FarmerRejectedApplicationSummary
          packageData={detail.package}
          subscriber={detail.subscriber}
          packageName={packageName}
        />
      );
    }

    return (
      <section className=" bg-white">
        <div className="">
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
    isSubRejected,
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
        <div className="flex flex-wrap items-center gap-2 px-4 pb-4 text-[14px]">
          {isSubStatusDetail ? (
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
          <div className="flex flex-col gap-4 bg-[#FCFCFC]" >
            {/* top card section */}
            <section className="m-4 rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
              {/* REJECTED STATE */}
              {isSubRejected && (
                <div className="flex flex-col gap-6 px-6 py-5">
                  <SubscriberNameIcon packageName={packageName} />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Submission Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{submissionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Rejection Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{rejectionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Rejected By</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">Organization</p>
                    </div>
                  </div>
                </div>
              )}

              {/* COMPLETED STATE */}
              {isSubCompleted && (
                <div className="flex flex-col gap-6 px-6 py-5">
                  <SubscriberNameIcon packageName={packageName} />
                  <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Crop</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.package?.packageTarget ?? '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Season</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.package?.season ?? '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Farm Size</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.location ? `${detail.subscriber.location}` : '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Total Package Value</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        ₦{detail.package?.totalValue?.toLocaleString() ?? '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Commitment Paid</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        ₦{detail.financingSnapshot.commitmentPaid?.toLocaleString() || '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Completion Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{completionDate}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* PENDING APPROVAL STATE */}
              {isSubPendingApproval && (
                <div className="flex flex-col gap-6 px-6 py-5">
                  <SubscriberNameIcon packageName={packageName} />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Status</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.type || 'Individual'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Date Enrolled</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{submissionDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Enrolled By</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.agent || '—'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-[12px] text-[#989898]">Organization</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detail.subscriber.location || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ALL OTHER STATES (Pending Commitment, Commitment Paid, Active / Input Released) */}
              {!isSubRejected && !isSubCompleted && !isSubPendingApproval && (
                <div className="flex flex-col gap-6 p-[24px]">
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <SubscriberNameIcon packageName={packageName} />
                    {/* Farmer Actions */}
                    <div className="flex flex-wrap items-center gap-3">
                      {isSubPendingCommitment && (
                        <button
                          type="button"
                          onClick={() => setIsPaymentModalOpen(true)}
                          className={PRIMARY_ACTION_CLASS}
                        >
                          <Payment02Icon color='#fff'/>
                          Pay Now
                        </button>
                      )}

                      {isSubCommitmentPaid && (
                        <button
                          type="button"
                          onClick={() => void handlePaymentInvoice()}
                          disabled={isDownloadingInvoice}
                          className={OUTLINE_ACTION_CLASS}
                        >
                          <Download className="h-4 w-4" />
                          {isDownloadingInvoice ? 'Downloading…' : 'Download Receipt'}
                        </button>
                      )}

                      {!isSubPendingCommitment && !isSubCommitmentPaid && (
                        <button
                          type="button"
                          onClick={() => setIsPaymentModalOpen(true)}
                          className={PRIMARY_ACTION_CLASS}
                        >
                          <Payment02Icon color='#fff'/>
                          Pay Now
                        </button>
                      )}
                    </div>
                  </div>

                  {/* State-specific breakdown grid */}
                  <div className="pt-2">
                    {isSubPendingCommitment && (
                      <div className="grid gap-4 sm:grid-cols-4">
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Approval Date</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">{submissionDate}</p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Payment Deadline</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            {detail.package?.repaymentEndDate ? formatInputFinancingDate(detail.package.repaymentEndDate) : '—'}
                          </p>
                        </div>
                      </div>
                    )}

                    {isSubCommitmentPaid && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Commitment Payment Date</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">{submissionDate}</p>
                        </div>
                      </div>
                    )}

                    {/* Active / Input Released Grid */}
                    {!isSubPendingCommitment && !isSubCommitmentPaid && (
                      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Crop</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            {detail.package?.packageTarget ?? '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Season</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            {detail.package?.season ?? '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Farm Size</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            {detail.subscriber.location ? `${detail.subscriber.location}` : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Package Value</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            ₦{detail.package?.totalValue?.toLocaleString() ?? '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Commitment Paid</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">
                            ₦{detail.financingSnapshot.commitmentPaid?.toLocaleString() ?? '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#9ca3af]">Input Release Date</p>
                          <p className="text-[14px] font-medium text-[#1e1e1e]">{releaseDate}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* this is the detail section content that is used to display the detail tabs */}
            {detailSectionContent}
          </div>
        ) : null}
      </div>

      <SelfPayModal
        isOpen={isPaymentModalOpen}
        mode={selfPayMode}
        businessCode={effectiveBusinessCode}
        subscriptionId={selfPaySubscriptionId ?? subscriptionId}
        subscriberUserId={subscriberUserId || null}
        subscriberName={subscriberName}
        packageName={packageName}
        suggestedAmount={selfPaySuggestedAmount}
        maxAmount={selfPayMaxAmount}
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

      <UploadCommissionLetterModal
        isOpen={isUploadLetterModalOpen}
        businessCode={businessCode ?? ''}
        organizationCode={organizationCode}
        subscriptionId={subscriptionId}
        onClose={() => setIsUploadLetterModalOpen(false)}
        onSuccess={() => setDocumentsRefreshKey((previous) => previous + 1)}
      />
    </div>
  );
};

/**
 * Farmer route entry for input financing subscriber detail.
 * Wraps content with InputFinancingProvider (pov="farmer").
 */
const FarmerInputFinancingSubscriberDetailPage: React.FC = () => (
  <InputFinancingProvider pov="farmer">
    <FarmerInputFinancingSubscriberDetailContent />
  </InputFinancingProvider>
);

export default FarmerInputFinancingSubscriberDetailPage;
