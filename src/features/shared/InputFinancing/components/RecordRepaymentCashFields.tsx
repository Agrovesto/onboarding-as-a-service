import { ChevronDown, Loader2 } from 'lucide-react';

import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  FIELD_SELECT_CLASS,
} from './recordRepaymentConstants';

import type { WalletListItem } from '@/services/shared/type';
import { walletDisplayName } from '@/utils/wallets';

export interface RecordRepaymentCashFieldsProps {
  amountInput: string;
  onAmountChange: (value: string) => void;
  wallets: WalletListItem[];
  walletsLoading: boolean;
  selectedWalletProviderId: number | '';
  onWalletChange: (value: number | '') => void;
  paymentDate: string;
  onPaymentDateChange: (value: string) => void;
}

/**
 * Wallet repayment form fields: amount, payback wallet, payment date.
 */
const RecordRepaymentCashFields: React.FC<RecordRepaymentCashFieldsProps> = ({
  amountInput,
  onAmountChange,
  wallets,
  walletsLoading,
  selectedWalletProviderId,
  onWalletChange,
  paymentDate,
  onPaymentDateChange,
}) => (
  <div className="space-y-4">
    <div>
      <label className={FIELD_LABEL_CLASS} htmlFor="repayment-amount-cash">
        Amount Paid (₦)
      </label>
      <input
        id="repayment-amount-cash"
        type="text"
        inputMode="decimal"
        value={amountInput}
        onChange={(event) => onAmountChange(event.target.value)}
        placeholder="Enter amount"
        className={FIELD_INPUT_CLASS}
      />
    </div>

    <div>
      <label className={FIELD_LABEL_CLASS} htmlFor="repayment-wallet">
        Payback Wallet
      </label>
      {walletsLoading ? (
        <div className="flex items-center gap-2 text-[13px] text-[#686868]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading wallets...
        </div>
      ) : (
        <div className="relative">
          <select
            id="repayment-wallet"
            value={selectedWalletProviderId}
            onChange={(event) => {
              const { value } = event.target;
              onWalletChange(value === '' ? '' : Number(value));
            }}
            disabled={wallets.length === 0}
            className={FIELD_SELECT_CLASS}
          >
            <option value="">Select wallet</option>
            {wallets.map((wallet) => (
              <option key={wallet.walletProviderId} value={wallet.walletProviderId}>
                {walletDisplayName(wallet)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686868]" />
        </div>
      )}
    </div>

    <div>
      <label className={FIELD_LABEL_CLASS} htmlFor="repayment-date-cash">
        Payment Date
      </label>
      <input
        id="repayment-date-cash"
        type="date"
        value={paymentDate}
        onChange={(event) => onPaymentDateChange(event.target.value)}
        className={FIELD_INPUT_CLASS}
      />
    </div>
  </div>
);

export default RecordRepaymentCashFields;
