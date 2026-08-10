import { Bell, Download, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import PendingApprovalFinancingOverview from './tabs/PendingApprovalFinancingOverview';


import InitiateCommitmentPaymentModal from '@/features/shared/InputFinancing/components/InitiateCommitmentPaymentModal';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import RejectSubscriptionModal from '@/features/shared/InputFinancing/components/RejectSubscriptionModal';
import {
  InputFinancingProvider,
  useInputFinancingContext,
} from '@/features/shared/InputFinancing/config/InputFinancingContext';
import type { SubscriberStatusTab } from '@/features/shared/InputFinancing/data/inputFinancingMockData';
import FinancingSnapshotTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/FinancingSnapshotTab';
import RepaymentHistoryTab from '@/features/shared/InputFinancing/SubscriberDetail/tabs/RepaymentHistoryTab';
import { downloadInputFinancingLetter } from '@/features/shared/InputFinancing/utils/downloadInputFinancingLetter';
import {
  formatInputFinancingDate,
  SUBSCRIPTION_APPROVAL_STATE,
  SUBSCRIBER_STATUS_LABELS,
  SUBSCRIBER_STATUS_TO_VIEW_TYPE,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import {
  approveSubscriberForInputFinancing,
  sendCommitmentReminderForInputFinancing,
  getSubscriptionDetailForInputFinancing,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetSubscriptionDetailForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectActiveOrganizationCode } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { SubscriberType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type SubscriberDetailTabId = 'financing-snapshot' | 'repayment-history';

const DEFAULT_DETAIL_TABS: { id: SubscriberDetailTabId; label: string }[] = [
  { id: 'financing-snapshot', label: 'Financing Snapshot' },
  { id: 'repayment-history', label: 'Repayment History' },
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
 * Organization POV subscription detail content. Must render under `InputFinancingProvider`.
 */
const OrganizationInputFinancingSubscriberDetailContent: React.FC = () => {
  const { subscriptionId: subscriptionIdParam } = useParams<{ subscriptionId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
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
  const [isApprovingOrRejecting, setIsApprovingOrRejecting] = useState<boolean>(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);

  const statusTab = useMemo((): SubscriberStatusTab | null => {
    const match = Object.entries(SUBSCRIBER_STATUS_TO_VIEW_TYPE).find(
      ([, subscriberViewType]) => subscriberViewType === viewType,
    );
    return match?.[0] != null ? (match[0] as SubscriberStatusTab) : null;
  }, [viewType]);

  const statusLabel = useMemo((): string => {
    if (statusTab == null) return '—';
    return SUBSCRIBER_STATUS_LABELS[statusTab];
  }, [statusTab]);

  const isOrgPendingApproval =
    viewType === SubscriberType.PENDING_APPROVAL || statusTab === 'pending-approval';

  const detailTabs = DEFAULT_DETAIL_TABS;

  const subscriberName = detail?.subscriber.name ?? locationState.subscriberName ?? '—';
  const subscriberUserId = locationState.subscriberUserId ?? '';

  const packageName = useMemo((): string => {
    const fromApi = detail?.package?.packageName ?? detail?.subscriber.package;
    return fromApi ?? locationState.packageName ?? '—';
  }, [detail?.package?.packageName, detail?.subscriber.package, locationState.packageName]);

  const listPath = getListPath();

  const loadDetail = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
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
      const response = await getSubscriptionDetailForInputFinancing(
        { businessCode, organizationCode },
        subscriptionId,
        viewType,
      );
      if (!response.succeeded) {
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
  }, [businessCode, organizationCode, subscriptionId, viewType]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    setActiveTab(detailTabs[0]?.id ?? 'financing-snapshot');
  }, [detailTabs]);

  const handleSendReminder = useCallback(async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !Number.isFinite(subscriptionId) ||
      subscriptionId <= 0
    ) {
      return;
    }
    if (isSendingReminder) return;

    setIsSendingReminder(true);
    try {
      const response = await sendCommitmentReminderForInputFinancing(
        { businessCode, organizationCode },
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
  }, [businessCode, organizationCode, isSendingReminder, subscriptionId]);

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
    [businessCode, organizationCode, isDownloadingLetter, subscriptionId],
  );

  const handleEscalateCase = useCallback((): void => {
    toast('Escalate case is not available yet.');
  }, []);

  const handleApproveOrReject = useCallback(
    async (approvalState: number, rejectionReason: string): Promise<void> => {
      if (
        !businessCode ||
        !organizationCode ||
        !Number.isFinite(subscriptionId) ||
        subscriptionId <= 0
      ) {
        return;
      }
      if (!subscriberUserId) {
        toast.error('Missing subscriber identifier. Please return to the subscribers list and try again.');
        return;
      }
      if (isApprovingOrRejecting) return;

      setIsApprovingOrRejecting(true);
      try {
        const response = await approveSubscriberForInputFinancing(
          { businessCode, organizationCode },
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
    [
      businessCode,
      organizationCode,
      subscriptionId,
      subscriberUserId,
      isApprovingOrRejecting,
      navigate,
      getListPath,
    ],
  );

  const handleApprove = useCallback(async (): Promise<void> => {
    await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.APPROVED, '');
  }, [handleApproveOrReject]);

  const handleReject = useCallback(async (rejectionReason: string): Promise<void> => {
    await handleApproveOrReject(SUBSCRIPTION_APPROVAL_STATE.REJECTED, rejectionReason);
    setIsRejectModalOpen(false);
  }, [handleApproveOrReject]);

  const showOrgPendingCommitmentActions =
    viewType === SubscriberType.PENDING_COMMITMENT || statusTab === 'pending-commitment';
  /** Org never shows commission letter on active; this flag suppresses default actions for active. */
  const isActiveStatus =
    viewType === SubscriberType.ACTIVE || statusTab === 'active';
  const showDefaultActions =
    !isOrgPendingApproval &&
    !showOrgPendingCommitmentActions &&
    !isActiveStatus;

  const tabContent = useMemo(() => {
    if (detail == null) return null;
    switch (activeTab) {
      case 'financing-snapshot':
        return <FinancingSnapshotTab snapshot={detail.financingSnapshot} />;
      case 'repayment-history':
        return <RepaymentHistoryTab repaymentHistory={detail.repaymentHistory} />;
      default:
        return null;
    }
  }, [activeTab, detail]);

  const detailSectionContent = useMemo((): React.ReactNode => {
    if (detail == null) return null;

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
  }, [activeTab, detail, detailTabs, isOrgPendingApproval, tabContent]);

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
          <Link to={listPath} className="text-[#686868] hover:text-[#059669]">
            Subscribers
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">{statusLabel}</span>
          <span className="text-[#686868]">{'>'}</span>
          <span className="text-[#686868]">{subscriberName}</span>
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
                        type="button"
                        onClick={() => void handleDownloadLetter('commission')}
                        disabled={isDownloadingLetter || isApprovingOrRejecting}
                        className={OUTLINE_ACTION_CLASS}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M10.9605 14.2319L11.3286 13.7717C11.6521 13.3674 12.339 13.4 12.6123 13.8325C12.9409 14.353 13.7528 14.2495 13.9779 13.7708C13.9897 13.7459 13.9603 13.8082 13.9854 13.5928C14.0104 13.3774 14 13.3282 13.9791 13.2299L12.6971 7.17607C12.3749 5.65463 12.2137 4.89391 11.6595 4.44695C11.1054 4 10.3232 4 8.75893 4H7.24107C5.67678 4 4.89463 4 4.34044 4.44695C3.78625 4.89391 3.62514 5.65463 3.30293 7.17607L2.02087 13.2299C2.00003 13.3282 1.98961 13.3774 2.01463 13.5928C2.03964 13.8082 2.01036 13.7459 2.02207 13.7708C2.24723 14.2495 3.05904 14.353 3.38777 13.8325C3.66101 13.4 4.34791 13.3674 4.67139 13.7717L5.03956 14.2319C5.50343 14.8116 6.47213 14.8116 6.936 14.2319L6.99387 14.1595C7.48607 13.5443 8.51393 13.5443 9.00613 14.1595L9.064 14.2319C9.52787 14.8116 10.4966 14.8116 10.9605 14.2319Z" stroke="#686868" stroke-width="0.866667" stroke-linejoin="round" />
                          <path d="M1.65525 6.33398C1.26504 5.92864 1.3385 5.4066 1.3385 4.10182C1.3385 2.79705 1.3385 2.14466 1.72871 1.73932C2.11892 1.33398 2.74694 1.33398 4.00299 1.33398H11.9965C13.2525 1.33398 13.8805 1.33398 14.2707 1.73932C14.6609 2.14466 14.6609 2.79705 14.6609 4.10182C14.6609 5.4066 14.7339 5.92864 14.3437 6.33398" stroke="#686868" stroke-width="0.866667" stroke-linecap="round" />
                          <path d="M8 6.66602H6" stroke="#686868" stroke-width="0.866667" stroke-linecap="round" stroke-linejoin="round" />
                          <path d="M9.33301 9.33398H5.33301" stroke="#686868" stroke-width="0.866667" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>

                        Download Commission Letter
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsRejectModalOpen(true)}
                        disabled={isApprovingOrRejecting}
                        className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#ff383c] bg-white px-4 py-2 text-[13px] font-medium text-[#ff383c] hover:bg-[#fff5f5] disabled:opacity-50"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M14.6663 8.00065C14.6663 4.31875 11.6815 1.33398 7.99967 1.33398C4.31777 1.33398 1.33301 4.31875 1.33301 8.00065C1.33301 11.6825 4.31777 14.6673 7.99967 14.6673C11.6815 14.6673 14.6663 11.6825 14.6663 8.00065Z" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M9.9996 10L6 6M6.00043 10L10 6" stroke="#FF383C" strokeWidth="0.866667" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Reject
                      </button>
                      <button
                        type="button"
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
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                      <p className="text-[12px] text-[#9ca3af]">Enrollment Date</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {formatInputFinancingDate(detail.subscriber.enrollmentDate)}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[12px] text-[#9ca3af]">Package</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">{packageName}</p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {detailSectionContent}
          </div>
        ) : null}
      </div>

      <InitiateCommitmentPaymentModal
        isOpen={isPaymentModalOpen}
        businessCode={businessCode}
        organizationCode={organizationCode || null}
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
    </div>
  );
};

/**
 * Organization Input Financing subscriber detail page with organization POV provider.
 */
const InputFinancingSubscriberDetailPage: React.FC = () => (
  <InputFinancingProvider pov="organization">
    <OrganizationInputFinancingSubscriberDetailContent />
  </InputFinancingProvider>
);

export default InputFinancingSubscriberDetailPage;
