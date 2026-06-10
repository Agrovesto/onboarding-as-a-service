/**
 * Static placeholder rows for the Repayment Breakdown tab until a real endpoint exists.
 * Values mirror the Figma design for package detail repayment installments.
 */

/** Single repayment installment row */
export interface RepaymentBreakdownRow {
  id: string;
  installment: number;
  dueDate: string;
  amount: number;
  paidDate: string;
}

/** Placeholder repayment installments for package detail */
export const REPAYMENT_BREAKDOWN_PLACEHOLDER: RepaymentBreakdownRow[] = [
  {
    id: '1',
    installment: 1,
    dueDate: '30 Jan 2026',
    amount: 45000,
    paidDate: '29 Jan 2026',
  },
  {
    id: '2',
    installment: 2,
    dueDate: '30 Jan 2026',
    amount: 45000,
    paidDate: '29 Jan 2026',
  },
  {
    id: '3',
    installment: 3,
    dueDate: '30 Jan 2026',
    amount: 45000,
    paidDate: '29 Jan 2026',
  },
  {
    id: '4',
    installment: 4,
    dueDate: '30 Jan 2026',
    amount: 45000,
    paidDate: '29 Jan 2026',
  },
];
