import { ChevronDown, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  COMMITMENT_PAID_FROM_ACCOUNT,
  COMMITMENT_PAY_FROM_OPTIONS,
  formatInputFinancingCurrency,
  parseCommitmentAmountInput,
  type CommitmentPaidFromAccount,
} from '../utils/inputFinancingHelpers';

import Drawer from '@/components/ui/Drawer';
import { useAppSelector } from '@/hooks';
import { initiateCommitmentPaymentForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { sharedApis } from '@/services/shared';
import type { WalletListItem } from '@/services/shared/type';
import { selectCurrentLoggedInUserRole, selectUser } from '@/states/slices/authReducer';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import { walletDisplayName } from '@/utils/wallets';

export interface InitiateCommitmentPaymentModalProps {
  isOpen: boolean;
  businessCode: string | null;
  organizationCode: string | null;
  subscriptionId: number | null;
  subscriberUserId: string | null;
  subscriberName?: string;
  /** @deprecated Use totalCommitmentRequired */
  commitmentAmount?: number;
  packageName?: string;
  totalCommitmentRequired?: number;
  amountPaidSoFar?: number;
  outstandingBalance?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

interface SummaryRowProps {
  label: string;
  value: string;
}

const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#b9b9b9] focus:border-[#059669]';

const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

const OUTLINE_BUTTON_CLASS =
  'flex-1 rounded-[16px] border border-[#E8E8E8] px-2 py-4 text-[14px] leading-none text-[#1e1e1e] hover:bg-[#f8f8f8] disabled:cursor-not-allowed disabled:opacity-50';

const PRIMARY_BUTTON_CLASS =
  'flex flex-1 items-center justify-center gap-2 rounded-[16px] border border-[#059669] bg-[#059669] px-2 py-4 text-[14px] leading-none text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Label/value row inside the payment information summary card.
 */
const SummaryRow: React.FC<SummaryRowProps> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-2.5">
    <span className="text-[13px] text-[#686868]">{label}</span>
    <span className="text-right text-[13px] font-medium text-[#1e1e1e]">{value}</span>
  </div>
);

interface PayFromWalletBalanceMessageProps {
  loading: boolean;
  wallet: WalletListItem | null;
}

/**
 * Renders the pay-from wallet balance helper text under Payment Capture.
 *
 * @param props - Loading state and matched wallet row.
 * @returns Balance message, loading indicator, or missing-wallet notice.
 */
const PayFromWalletBalanceMessage: React.FC<PayFromWalletBalanceMessageProps> = ({
  loading,
  wallet,
}) => {
  if (loading) {
    return (
      <p className="flex items-center gap-2 text-[12px] text-[#686868]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading balance…
      </p>
    );
  }

  if (wallet != null) {
    const balanceLabel = Number(wallet.walletBalance || 0).toLocaleString('en-NG');
    return (
      <p className="text-[12px] text-[#686868]">
        The wallet currently holds a balance of {balanceLabel}.
      </p>
    );
  }

  return <p className="text-[12px] text-[#686868]">No wallet found for this pay-from account.</p>;
};

/**
 * Picks the primary wallet used for commitment payment (active first, else first row).
 *
 * @param wallets - Wallets loaded for the selected pay-from account
 * @returns Selected wallet or null when none exist
 */
const selectPrimaryPayFromWallet = (wallets: WalletListItem[]): WalletListItem | null => {
  if (wallets.length === 0) return null;
  const activeWallet = wallets.find((wallet) => wallet.isActive);
  return activeWallet ?? wallets[0];
};

/**
 * Green cash-stack icon used in the commitment payment drawer header.
 */
const CommitmentPaymentHeaderIcon: React.FC = () => (
  <svg width="71" height="71" viewBox="0 0 71 71" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <g filter="url(#filter0_dd_commitment_payment)">
      <rect x="7.53125" y="7.53125" width="55" height="55" rx="16" fill="white" />
      <rect x="8.03125" y="8.03125" width="54" height="54" rx="15.5" stroke="#008F62" />
      <path
        d="M26.0312 43.5312C25.4813 43.5312 25.0104 43.3354 24.6188 42.9438C24.2271 42.5521 24.0312 42.0813 24.0312 41.5312V30.5312H26.0312V41.5312H43.0312V43.5312H26.0312ZM30.0312 39.5312C29.4813 39.5312 29.0104 39.3354 28.6188 38.9438C28.2271 38.5521 28.0312 38.0813 28.0312 37.5312V29.5312C28.0312 28.9813 28.2271 28.5104 28.6188 28.1188C29.0104 27.7271 29.4813 27.5312 30.0312 27.5312H44.0312C44.5813 27.5312 45.0521 27.7271 45.4438 28.1188C45.8354 28.5104 46.0312 28.9813 46.0312 29.5312V37.5312C46.0312 38.0813 45.8354 38.5521 45.4438 38.9438C45.0521 39.3354 44.5813 39.5312 44.0312 39.5312H30.0312ZM32.0312 37.5312C32.0312 36.9812 31.8354 36.5104 31.4437 36.1188C31.0521 35.7271 30.5813 35.5312 30.0312 35.5312V37.5312H32.0312ZM42.0312 37.5312H44.0312V35.5312C43.4813 35.5312 43.0104 35.7271 42.6187 36.1188C42.2271 36.5104 42.0312 36.9812 42.0312 37.5312ZM37.0312 36.5312C37.8646 36.5312 38.5729 36.2396 39.1562 35.6562C39.7396 35.0729 40.0312 34.3646 40.0312 33.5312C40.0312 32.6979 39.7396 31.9896 39.1562 31.4062C38.5729 30.8229 37.8646 30.5312 37.0312 30.5312C36.1979 30.5312 35.4896 30.8229 34.9062 31.4062C34.3229 31.9896 34.0312 32.6979 34.0312 33.5312C34.0312 34.3646 34.3229 35.0729 34.9062 35.6562C35.4896 36.2396 36.1979 36.5312 37.0312 36.5312ZM30.0312 31.5312C30.5813 31.5312 31.0521 31.3354 31.4437 30.9438C31.8354 30.5521 32.0312 30.0812 32.0312 29.5312H30.0312V31.5312ZM44.0312 31.5312V29.5312H42.0312C42.0312 30.0812 42.2271 30.5521 42.6187 30.9438C43.0104 31.3354 43.4813 31.5312 44.0312 31.5312Z"
        fill="#059669"
      />
    </g>
    <defs>
      <filter
        id="filter0_dd_commitment_payment"
        x="-0.00108528"
        y="-0.00108528"
        width="70.0647"
        height="70.0647"
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feFlood floodOpacity="0" result="BackgroundImageFix" />
        <feColorMatrix
          in="SourceAlpha"
          type="matrix"
          values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          result="hardAlpha"
        />
        <feMorphology radius="7.53234" operator="dilate" in="SourceAlpha" result="effect1_dropShadow" />
        <feOffset />
        <feComposite in2="hardAlpha" operator="out" />
        <feColorMatrix type="matrix" values="0 0 0 0 0.133333 0 0 0 0 1 0 0 0 0 0.725556 0 0 0 0.05 0" />
        <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow" />
        <feColorMatrix
          in="SourceAlpha"
          type="matrix"
          values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          result="hardAlpha"
        />
        <feOffset />
        <feGaussianBlur stdDeviation="2" />
        <feComposite in2="hardAlpha" operator="out" />
        <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
        <feBlend mode="normal" in2="effect1_dropShadow" result="effect2_dropShadow" />
        <feBlend mode="normal" in="SourceGraphic" in2="effect2_dropShadow" result="shape" />
      </filter>
    </defs>
  </svg>
);

/**
 * Drawer for confirming a subscriber commitment payment (org/agent POV).
 * Matches Figma: payment summary, pay-from, wallet balance, and amount.
 */
const InitiateCommitmentPaymentModal: React.FC<InitiateCommitmentPaymentModalProps> = ({
  isOpen,
  businessCode,
  organizationCode,
  subscriptionId,
  subscriberUserId,
  subscriberName,
  commitmentAmount = 0,
  packageName,
  totalCommitmentRequired,
  amountPaidSoFar = 0,
  outstandingBalance,
  onClose,
  onSuccess,
}) => {
  const currentUser = useAppSelector(selectUser);
  const currentUserId = currentUser?.id ?? null;
  const currentLoggedInUserRole: string = useAppSelector(selectCurrentLoggedInUserRole);

  const [amountInput, setAmountInput] = useState<string>('');
  const [paidFromAccount, setPaidFromAccount] = useState<CommitmentPaidFromAccount | ''>(
    COMMITMENT_PAID_FROM_ACCOUNT.SUBSCRIBER,
  );
  const [payFromWallets, setPayFromWallets] = useState<WalletListItem[]>([]);
  const [payFromWalletsLoading, setPayFromWalletsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const resolvedTotalRequired = totalCommitmentRequired ?? commitmentAmount;
  const resolvedOutstanding =
    outstandingBalance ?? Math.max(resolvedTotalRequired - amountPaidSoFar, 0);

  const summaryRows = useMemo(
    () => [
      { label: 'Subscriber', value: subscriberName ?? '—' },
      { label: 'Package', value: packageName ?? '—' },
      {
        label: 'Total Commitment Required',
        value: formatInputFinancingCurrency(resolvedTotalRequired),
      },
      {
        label: 'Amount Paid So Far',
        value: formatInputFinancingCurrency(amountPaidSoFar),
      },
      {
        label: 'Outstanding Balance',
        value: formatInputFinancingCurrency(resolvedOutstanding),
      },
    ],
    [amountPaidSoFar, packageName, resolvedOutstanding, resolvedTotalRequired, subscriberName],
  );

  const selectedPayFromOption = useMemo(
    () => COMMITMENT_PAY_FROM_OPTIONS.find((option) => option.value === paidFromAccount) ?? null,
    [paidFromAccount],
  );

  const matchedPayFromWallet = useMemo(
    (): WalletListItem | null => selectPrimaryPayFromWallet(payFromWallets),
    [payFromWallets],
  );

  const resetFormState = useCallback((): void => {
    setAmountInput('');
    setPaidFromAccount(COMMITMENT_PAID_FROM_ACCOUNT.SUBSCRIBER);
    setPayFromWallets([]);
    setIsSubmitting(false);
  }, []);

  /**
   * Loads wallets for the selected pay-from account (subscriber or current user).
   *
   * @param account - PaidFromAccount value selected in the drawer
   * @returns Resolves when wallets are loaded or cleared
   */
  const loadPayFromWallets = useCallback(
    async (account: CommitmentPaidFromAccount): Promise<void> => {
      const walletOwnerUserId =
        account === COMMITMENT_PAID_FROM_ACCOUNT.CURRENT_USER
          ? currentUserId
          : subscriberUserId;

      if (!businessCode || !walletOwnerUserId) {
        setPayFromWallets([]);
        return;
      }

      setPayFromWalletsLoading(true);
      try {
        const response = await sharedApis.getUserWallets({
          businessCode,
          userId: walletOwnerUserId,
          pageNumber: 1,
          pageSize: 50,
        });
        setPayFromWallets(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        console.error('Failed to fetch pay-from wallets', error);
        setPayFromWallets([]);
      } finally {
        setPayFromWalletsLoading(false);
      }
    },
    [businessCode, currentUserId, subscriberUserId],
  );

  useEffect(() => {
    if (!isOpen) {
      resetFormState();
      return;
    }

    if (resolvedOutstanding > 0) {
      setAmountInput(String(resolvedOutstanding));
    } else {
      setAmountInput('');
    }
    setPaidFromAccount(COMMITMENT_PAID_FROM_ACCOUNT.SUBSCRIBER);
  }, [isOpen, resetFormState, resolvedOutstanding]);

  useEffect(() => {
    if (!isOpen || paidFromAccount === '') {
      setPayFromWallets([]);
      return;
    }
    void loadPayFromWallets(paidFromAccount);
  }, [isOpen, paidFromAccount, loadPayFromWallets]);

  const handleClose = useCallback((): void => {
    if (isSubmitting) return;
    resetFormState();
    onClose();
  }, [isSubmitting, onClose, resetFormState]);

  const handleConfirm = async (): Promise<void> => {
    if (
      !businessCode ||
      !organizationCode ||
      subscriptionId == null ||
      subscriptionId <= 0 ||
      !subscriberUserId ||
      isSubmitting
    ) {
      toast.error('Missing subscription details.');
      return;
    }

    if (paidFromAccount === '') {
      toast.error('Select a pay-from account.');
      return;
    }

    if (matchedPayFromWallet == null) {
      toast.error('No wallet found for the selected pay-from account.');
      return;
    }

    const parsedAmount = parseCommitmentAmountInput(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Enter a valid amount.');
      return;
    }

    if (resolvedOutstanding > 0 && parsedAmount > resolvedOutstanding) {
      toast.error('Amount cannot exceed the outstanding balance.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await initiateCommitmentPaymentForInputFinancing(
        { businessCode, organizationCode, currentLoggedInUserRole },
        subscriptionId,
        subscriberUserId,
        {
          amount: parsedAmount,
          walletProviderId: matchedPayFromWallet.walletProviderId,
          paidFromAccount,
        },
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to collect commitment payment.');
        return;
      }
      toast.success(response.message || 'Commitment payment collected.');
      resetFormState();
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to collect commitment payment', error);
      toast.error(getApiErrorMessage(error, 'Failed to collect commitment payment.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const showPayFromWalletBalance = paidFromAccount !== '';

  return (
    <Drawer isOpen={isOpen} onClose={handleClose} floatingCloseBtn>
      <div className="flex h-full flex-col pb-8">
        <div className="mb-4 flex flex-col items-center gap-2 px-6 pt-2 text-center">
          <div className="mx-auto flex items-center justify-center">
            <CommitmentPaymentHeaderIcon />
          </div>
          <h2 className="text-[20px] font-semibold text-[#1e1e1e]">Confirm Commitment Payment</h2>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto border-y border-[#EFEFF3] bg-[#fcfcfc] p-6">
          <div>
            <p className="mb-2 text-[13px] font-medium text-[#686868]">Payment Information</p>
            <div className="rounded-[12px] border border-[#efeff3] bg-white px-4 py-1">
              {summaryRows.map((row) => (
                <SummaryRow key={row.label} label={row.label} value={row.value} />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-[13px] font-medium text-[#686868]">Payment Capture</p>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-pay-from">
                  Pay From
                </label>
                <div className="relative">
                  <select
                    id="commitment-pay-from"
                    value={paidFromAccount}
                    onChange={(event) => {
                      const { value } = event.target;
                      if (value === '') {
                        setPaidFromAccount('');
                        return;
                      }
                      setPaidFromAccount(Number(value) as CommitmentPaidFromAccount);
                    }}
                    className={FIELD_SELECT_CLASS}
                  >
                    <option value="">Select</option>
                    {COMMITMENT_PAY_FROM_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
                </div>
                {selectedPayFromOption != null ? (
                  <div className="mt-2 rounded-[10px] border border-[#efeff3] bg-[#f8f8f8] px-3 py-2.5">
                    <p className="text-[12px] text-[#686868]">{selectedPayFromOption.description}</p>
                  </div>
                ) : null}
              </div>

              {showPayFromWalletBalance ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#efeff3] bg-white px-3 py-3">
                  <span className="text-[13px] font-medium text-[#1e1e1e]">
                    {matchedPayFromWallet != null
                      ? walletDisplayName(matchedPayFromWallet)
                      : 'Wallet'}
                  </span>
                  <div className="rounded-[8px] border border-[#efeff3] bg-[#fafafa] px-3 py-2">
                    <PayFromWalletBalanceMessage
                      loading={payFromWalletsLoading}
                      wallet={matchedPayFromWallet}
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-amount">
                  Amount (₦)
                </label>
                <input
                  id="commitment-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(event) => setAmountInput(event.target.value)}
                  placeholder="Enter amount"
                  className={FIELD_INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-6 pt-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className={OUTLINE_BUTTON_CLASS}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting || payFromWalletsLoading}
            className={PRIMARY_BUTTON_CLASS}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing…
              </>
            ) : (
              'Confirm Payment'
            )}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default InitiateCommitmentPaymentModal;
