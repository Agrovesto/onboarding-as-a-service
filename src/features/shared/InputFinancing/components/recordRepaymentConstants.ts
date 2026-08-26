/**
 * Backend paymentChannel values for record-repayment.
 * Wallet=1, OfflineBankTransfer=2, Cash=3, PaymentGateway=4, Produce=5, POS=6
 */
export const REPAYMENT_PAYMENT_CHANNEL = {
  Wallet: 1,
  Produce: 5,
} as const;

export type RepaymentPaymentType = 'wallet' | 'produce';

export const FIELD_INPUT_CLASS =
  'w-full rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none placeholder:text-[#b9b9b9] focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

export const FIELD_SELECT_CLASS =
  'w-full appearance-none rounded-[10px] border border-[#e4e4e6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-[#059669] disabled:bg-[#fafafa] disabled:text-[#9ca3af]';

export const FIELD_LABEL_CLASS = 'mb-1 block text-[13px] text-[#686868]';
