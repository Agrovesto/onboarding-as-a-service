import { Loader2 } from 'lucide-react';
import { type UIEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { useInputFinancingContextOptional } from '../config/InputFinancingContext';
import {
  filterPackagesForSubscriberKind,
  fetchAgentFarmersForSelect,
  fetchAgentMembershipsForSelect,
  fetchOrganizationFarmersForSelect,
  fetchOrganizationMembershipsForSelect,
  type InputPackageOption,
  type SubscriberKind,
  type SubscriberSelectOption,
} from '../utils/addSubscriberHelpers';
import { formatInputFinancingCurrency } from '../utils/inputFinancingHelpers';

import { Add_Agent_Icon } from '@/components/iconSvgs';
import Drawer from '@/components/ui/Drawer';
import { useAppSelector } from '@/hooks';
import {
  addSubscriberToInputFinancing,
  getInputPackageById,
  getInputPackages,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectUser } from '@/states/slices/authReducer';
import { InputSubScriptionType } from '@/utils/functions/Enums';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';

type AddSubscriberStep = 'form' | 'summary';

export interface AddSubscriberDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  businessCode: string | null;
  organizationCode: string | null;
  onSuccess: () => void;
}

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669]';

const OUTLINE_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50';

const PRIMARY_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#059669] bg-[#059669] px-2 py-4 text-[14px] leading-none text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50';

const SUBSCRIBER_PAGE_SIZE = 10;

const SUBSCRIBER_KIND_LABELS: Record<SubscriberKind, string> = {
  farmer: 'Farmer',
  membership: 'Membership',
};

const SubscriberKindRadioIndicator: React.FC<{ selected: boolean }> = ({ selected }) => {
  if (selected) {
    return (
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-4 border-[#059669]">
        <span className="h-2 w-2 rounded-full bg-white" />
      </span>
    );
  }

  return <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#d1d5db]" aria-hidden />;
};

/**
 * Two-step drawer for adding a farmer or membership subscriber to a financing package.
 */
const AddSubscriberDrawer: React.FC<AddSubscriberDrawerProps> = ({
  isOpen,
  onClose,
  businessCode,
  organizationCode,
  onSuccess,
}) => {
  const { isAgent } = useInputFinancingContextOptional();
  const user = useAppSelector(selectUser);
  const [step, setStep] = useState<AddSubscriberStep>('form');
  const [subscriberKind, setSubscriberKind] = useState<SubscriberKind | null>(null);
  const [subscribers, setSubscribers] = useState<SubscriberSelectOption[]>([]);
  const [subscribersPage, setSubscribersPage] = useState<number>(1);
  const [subscribersHasMore, setSubscribersHasMore] = useState<boolean>(false);
  const [subscribersLoadingMore, setSubscribersLoadingMore] = useState<boolean>(false);
  const [isSubscriberListOpen, setIsSubscriberListOpen] = useState<boolean>(false);
  const [packages, setPackages] = useState<InputPackageOption[]>([]);
  const [selectedSubscriberUserId, setSelectedSubscriberUserId] = useState<string>('');
  const [selectedPackageId, setSelectedPackageId] = useState<number>(0);
  const [packageDetail, setPackageDetail] = useState<GetPackagesDetailsResponse['data'] | null>(
    null,
  );
  const [subscribersLoading, setSubscribersLoading] = useState<boolean>(false);
  const [packagesLoading, setPackagesLoading] = useState<boolean>(false);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const lastLoadKeyRef = useRef<string | null>(null);

  const resetDrawerState = useCallback((): void => {
    setStep('form');
    setSubscriberKind(null);
    setSubscribers([]);
    setSubscribersPage(1);
    setSubscribersHasMore(false);
    setSubscribersLoadingMore(false);
    setIsSubscriberListOpen(false);
    setPackages([]);
    setSelectedSubscriberUserId('');
    setSelectedPackageId(0);
    setPackageDetail(null);
    setSubscribersLoading(false);
    setPackagesLoading(false);
    setDetailLoading(false);
    setIsSubmitting(false);
  }, []);

  const handleClose = useCallback((): void => {
    if (isSubmitting) return;
    resetDrawerState();
    onClose();
  }, [isSubmitting, onClose, resetDrawerState]);

  const loadPackages = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setPackagesLoading(true);
    try {
      const response = await getInputPackages({ businessCode });
      if (!response.succeeded) {
        toast.error(response.message || 'Unable to load financing packages.');
        setPackages([]);
        return;
      }
      setPackages(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to load financing packages', error);
      toast.error('Unable to load financing packages.');
      setPackages([]);
    } finally {
      setPackagesLoading(false);
    }
  }, [businessCode]);

  const loadSubscribers = useCallback(
    async (pageNumber = 1, append = false): Promise<void> => {
      if (!businessCode || !subscriberKind) {
        setSubscribers([]);
        setSubscribersPage(1);
        setSubscribersHasMore(false);
        setSubscribersLoading(false);
        setSubscribersLoadingMore(false);
        return;
      }

      if (append) {
        setSubscribersLoadingMore(true);
      } else {
        setSubscribersLoading(true);
        setSubscribers([]);
        setSubscribersPage(1);
        setSubscribersHasMore(false);
      }

      try {
        if (isAgent) {
          const agentUserId = user?.id ?? '';
          if (!agentUserId) {
            throw new Error('Unable to identify the current agent.');
          }
          if (subscriberKind === 'farmer') {
            const pageResult = await fetchAgentFarmersForSelect(
              businessCode,
              agentUserId,
              pageNumber,
              SUBSCRIBER_PAGE_SIZE,
            );
            setSubscribers((prev) => (append ? [...prev, ...pageResult.rows] : pageResult.rows));
            setSubscribersPage(pageResult.pageNumber);
            setSubscribersHasMore(pageResult.hasMore);
            return;
          }
          const pageResult = await fetchAgentMembershipsForSelect(
            businessCode,
            pageNumber,
            SUBSCRIBER_PAGE_SIZE,
          );
          setSubscribers((prev) => (append ? [...prev, ...pageResult.rows] : pageResult.rows));
          setSubscribersPage(pageResult.pageNumber);
          setSubscribersHasMore(pageResult.hasMore);
          return;
        }

        if (subscriberKind === 'farmer') {
          const pageResult = await fetchOrganizationFarmersForSelect(
            businessCode,
            pageNumber,
            SUBSCRIBER_PAGE_SIZE,
          );
          setSubscribers((prev) => (append ? [...prev, ...pageResult.rows] : pageResult.rows));
          setSubscribersPage(pageResult.pageNumber);
          setSubscribersHasMore(pageResult.hasMore);
          return;
        }
        const pageResult = await fetchOrganizationMembershipsForSelect(
          businessCode,
          pageNumber,
          SUBSCRIBER_PAGE_SIZE,
        );
        setSubscribers((prev) => (append ? [...prev, ...pageResult.rows] : pageResult.rows));
        setSubscribersPage(pageResult.pageNumber);
        setSubscribersHasMore(pageResult.hasMore);
      } catch (error) {
        console.error('Failed to load subscribers', error);
        toast.error(
          subscriberKind === 'farmer'
            ? 'Unable to load farmers.'
            : 'Unable to load memberships.',
        );
        if (!append) {
          setSubscribers([]);
        }
      } finally {
        setSubscribersLoading(false);
        setSubscribersLoadingMore(false);
      }
    },
    [businessCode, isAgent, subscriberKind, user?.id],
  );

  useEffect(() => {
    if (!isOpen || !businessCode) {
      lastLoadKeyRef.current = null;
      return;
    }

    void loadPackages();

    if (!subscriberKind) {
      setSubscribers([]);
      setSubscribersPage(1);
      setSubscribersHasMore(false);
      return;
    }

    const loadKey = `${businessCode}:${subscriberKind}`;
    if (lastLoadKeyRef.current === loadKey) {
      return;
    }

    lastLoadKeyRef.current = loadKey;
    void loadSubscribers(1, false);
  }, [businessCode, isOpen, loadPackages, loadSubscribers, subscriberKind]);

  const filteredPackages = useMemo(
    () =>
      subscriberKind == null
        ? []
        : filterPackagesForSubscriberKind(packages, subscriberKind),
    [packages, subscriberKind],
  );

  const subscriberOptions = useMemo(
    () =>
      subscribers.map((subscriber) => ({
        value: subscriber.userId,
        label: subscriber.name,
      })),
    [subscribers],
  );

  const selectedSubscriberName = useMemo((): string => {
    if (!selectedSubscriberUserId) return '—';
    const match = subscriberOptions.find((option) => option.value === selectedSubscriberUserId);
    return match?.label ?? '—';
  }, [selectedSubscriberUserId, subscriberOptions]);

  const selectedPackage = useMemo(
    () => filteredPackages.find((pkg) => pkg.id === selectedPackageId) ?? null,
    [filteredPackages, selectedPackageId],
  );

  const canContinue =
    Boolean(businessCode) &&
    subscriberKind != null &&
    selectedSubscriberUserId.trim() !== '' &&
    selectedPackageId > 0 &&
    !subscribersLoading &&
    !subscribersLoadingMore &&
    !packagesLoading &&
    !detailLoading;

  const handleSubscriberKindChange = (kind: SubscriberKind): void => {
    setSubscriberKind(kind);
    setSelectedSubscriberUserId('');
    setSelectedPackageId(0);
    setPackageDetail(null);
    setSubscribers([]);
    setSubscribersPage(1);
    setSubscribersHasMore(false);
    setIsSubscriberListOpen(false);
    setStep('form');
  };

  const handleSubscriberListScroll = (event: UIEvent<HTMLDivElement>): void => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 32;

    if (!isNearBottom || !subscribersHasMore || subscribersLoading || subscribersLoadingMore) {
      return;
    }

    void loadSubscribers(subscribersPage + 1, true);
  };

  const handleContinue = async (): Promise<void> => {
    if (!businessCode || !subscriberKind || !canContinue) return;

    setDetailLoading(true);
    try {
      const response = await getInputPackageById({ businessCode }, selectedPackageId);
      if (!response.succeeded) {
        toast.error(response.message || 'Unable to load package details.');
        return;
      }
      setPackageDetail(response.data);
      setStep('summary');
    } catch (error) {
      console.error('Failed to load package details', error);
      toast.error(getApiErrorMessage(error, 'Unable to load package details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      !subscriberKind ||
      !selectedSubscriberUserId ||
      selectedPackageId <= 0
    ) {
      return;
    }

    setIsSubmitting(true);
    try {
      const subscriberType =
        subscriberKind === 'farmer'
          ? InputSubScriptionType.INDIVIDUAL
          : InputSubScriptionType.MEMBERSHIP;

      const response = await addSubscriberToInputFinancing(
        { businessCode, organizationCode },
        selectedPackageId,
        {
          subscriberUserId: selectedSubscriberUserId,
          packageId: selectedPackageId,
          subscriberType,
        },
      );

      if (!response.succeeded) {
        toast.error(response.message || 'Failed to add subscriber.');
        return;
      }

      toast.success(response.message || 'Subscriber submitted for approval.');
      resetDrawerState();
      onClose();
      onSuccess();
    } catch (error) {
      console.error('Failed to add subscriber', error);
      toast.error(getApiErrorMessage(error, 'Failed to add subscriber.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryRows = [
    { label: 'Subscriber', value: selectedSubscriberName },
    { label: 'Package', value: packageDetail?.name ?? selectedPackage?.name ?? '—' },
    {
      label: 'Total Value',
      value: formatInputFinancingCurrency(
        packageDetail?.financialStructure.totalFinancingValue ??
        selectedPackage?.totalFinancingValue ??
        0,
      ),
    },
    {
      label: 'Commitment Required',
      value: formatInputFinancingCurrency(
        packageDetail?.financialStructure.commitmentValue ?? selectedPackage?.commitmentValue ?? 0,
      ),
    },
    {
      label: 'Repayment Duration',
      value: packageDetail?.financialStructure.repaymentPeriod.trim() ?? '—',
    },
  ];

  return (
    <Drawer isOpen={isOpen} onClose={handleClose}>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 px-6 text-center">
          <div className="mx-auto flex items-center justify-center">
            <Add_Agent_Icon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Add Subscriber</h2>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto border-y border-[#EFEFF3] bg-[#fcfcfc] p-6">
          {step === 'form' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(['farmer', 'membership'] as const).map((kind) => {
                  const isSelected = subscriberKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => handleSubscriberKindChange(kind)}
                      className={`flex items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-3 text-left transition-colors hover:bg-[#fafafa] ${isSelected ? 'text-[#059669]' : 'text-[#686868]'
                        }`}
                    >
                      <SubscriberKindRadioIndicator selected={isSelected} />
                      <span className="text-[14px] font-medium">{SUBSCRIBER_KIND_LABELS[kind]}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  className="mb-1 block text-[13px] text-[#686868]"
                  htmlFor="select-subscriber"
                >
                  Select Subscriber
                </label>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsSubscriberListOpen((prev) => !prev)}
                    disabled={subscriberKind == null}
                    className={`flex w-full items-center justify-between rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-left text-[14px] text-[#1e1e1e] ${subscriberKind == null ? 'cursor-not-allowed opacity-60' : ''}`}
                  >
                    <span>{selectedSubscriberUserId ? selectedSubscriberName : 'Select subscriber'}</span>
                    <span className="text-[12px] text-[#686868]">{isSubscriberListOpen ? '▲' : '▼'}</span>
                  </button>

                  {isSubscriberListOpen ? (
                    <div
                      className="max-h-60 overflow-y-auto rounded-[10px] border border-[#e4e4e6] bg-white"
                      onScroll={handleSubscriberListScroll}
                    >
                      {subscribersLoading && subscribers.length === 0 ? (
                        <div className="flex items-center gap-2 px-3 py-3 text-[13px] text-[#686868]">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading subscribers...
                        </div>
                      ) : null}

                      {!subscribersLoading && subscribers.length === 0 && subscriberKind != null ? (
                        <div className="px-3 py-3 text-[13px] text-[#9ca3af]">
                          No {subscriberKind === 'farmer' ? 'farmers' : 'memberships'} found.
                        </div>
                      ) : null}

                      {subscriberOptions.map((option) => {
                        const isSelected = option.value === selectedSubscriberUserId;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSelectedSubscriberUserId(option.value);
                              setIsSubscriberListOpen(false);
                            }}
                            className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-[13px] transition-colors ${isSelected
                              ? 'bg-[#ecfdf5] text-[#059669]'
                              : 'text-[#1e1e1e] hover:bg-[#fafafa]'
                              }`}
                          >
                            <span>{option.label}</span>
                            {isSelected ? <span className="text-[12px]">Selected</span> : null}
                          </button>
                        );
                      })}

                      {subscribersLoadingMore ? (
                        <div className="flex items-center justify-center gap-2 px-3 py-3 text-[13px] text-[#686868]">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading more...
                        </div>
                      ) : null}

                      {!subscribersLoading && !subscribersLoadingMore && !subscribersHasMore && subscribers.length > 0 ? (
                        <div className="px-3 py-2 text-[12px] text-[#9ca3af]">End of list</div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="select-package">
                  Select Financing Package
                </label>
                {packagesLoading ? (
                  <div className="flex items-center gap-2 text-[13px] text-[#686868]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading packages...
                  </div>
                ) : (
                  <select
                    id="select-package"
                    value={selectedPackageId > 0 ? String(selectedPackageId) : ''}
                    onChange={(event) => {
                      setSelectedPackageId(
                        event.target.value === '' ? 0 : Number(event.target.value),
                      );
                    }}
                    disabled={subscriberKind == null}
                    className={`${FIELD_SELECT_CLASS} ${selectedPackageId <= 0 ? 'text-[#9ca3af]' : ''
                      }`}
                  >
                    <option value="">Select</option>
                    {filteredPackages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id} className="text-[#1e1e1e]">
                        {pkg.name}
                      </option>
                    ))}
                  </select>
                )}
                {subscriberKind != null &&
                  !packagesLoading &&
                  filteredPackages.length === 0 ? (
                  <p className="mt-1 text-[12px] text-[#9ca3af]">
                    No compatible active packages found.
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-[#686868]">Summary</p>
              <div className="rounded-[12px] border border-[#efeff3] bg-white p-4">
                <div className="space-y-3">
                  {summaryRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-start justify-between gap-4 text-[13px]"
                    >
                      <span className="text-[#686868]">{row.label}</span>
                      <span className="text-right font-medium text-[#1e1e1e]">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 pt-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting || detailLoading}
            className={OUTLINE_BUTTON_CLASS}
          >
            Cancel
          </button>
          {step === 'form' ? (
            <button
              type="button"
              onClick={() => void handleContinue()}
              disabled={!canContinue}
              className={PRIMARY_BUTTON_CLASS}
            >
              {detailLoading ? 'Loading...' : 'Continue'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
              className={PRIMARY_BUTTON_CLASS}
            >
              {isSubmitting ? 'Submitting...' : 'Submit for Approval'}
            </button>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default AddSubscriberDrawer;
