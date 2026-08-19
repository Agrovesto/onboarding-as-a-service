import { useState } from 'react';

import CommitmentPaymentDatesModal from '../components/CommitmentPaymentDatesModal';
import RepaymentDatesModal from '../components/RepaymentDatesModal';

import {
  formatEquityPercent,
  formatInputFinancingCurrency,
  formatInputFinancingDateRange,
} from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type PackageDetail = GetPackagesDetailsResponse['data'];

export interface FinancialStructureTabProps {
  /** Package detail from getInputPackageById */
  detail: PackageDetail;
  /** Package id for financial date updates */
  packageId: number;
  /** Refetch package detail after a successful date update */
  onRefresh: () => void;
  /** Opens CreatePackageDrawer in edit mode (Reconfigure Package) */
  onReconfigure: () => void;
}

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

const DetailField = ({
  label,
  value,
  onEdit,
}: {
  label: string;
  value: string;
  onEdit?: () => void;
}) => (
  <div>
    <p className="mb-1 text-[12px] text-[#9ca3af]">{label}</p>
    <div className="flex items-center gap-2">
      <p className="text-[14px] font-medium text-[#1e1e1e]">{value}</p>
      {onEdit != null ? (
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex text-[#9ca3af] hover:text-[#686868]"
          aria-label={`Edit ${label}`}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4.76675 11.5666L11.5666 4.76675C11.8846 4.44869 12.0437 4.28966 12.1287 4.1181C12.2905 3.7917 12.2905 3.40847 12.1287 3.08206C12.0437 2.91051 11.8846 2.75148 11.5666 2.43342C11.2485 2.11535 11.0895 1.95632 10.9179 1.87131C10.5915 1.70956 10.2083 1.70956 9.88188 1.87131C9.71032 1.95632 9.5513 2.11535 9.23327 2.43342L2.43342 9.23323C2.09621 9.5704 1.92761 9.73904 1.83881 9.95342C1.75 10.1678 1.75 10.4063 1.75 10.8831V12.2499H3.11683C3.59371 12.2499 3.83215 12.2499 4.04655 12.1612C4.26095 12.0724 4.42955 11.9037 4.76675 11.5666Z" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M7 12.25H10.5" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M8.45898 3.20898L10.7923 5.54232" stroke="#686868" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>

        </button>
      ) : null}
    </div>
  </div>
);

/**
 * Financial Structure tab showing package economics and wallet details.
 */
const FinancialStructureTab: React.FC<FinancialStructureTabProps> = ({
  detail,
  packageId,
  onRefresh,
  onReconfigure,
}) => {
  const { financialStructure, repaymentWallet } = detail;
  const [isCommitmentDatesOpen, setIsCommitmentDatesOpen] = useState<boolean>(false);
  const [isRepaymentDatesOpen, setIsRepaymentDatesOpen] = useState<boolean>(false);

  const paybackWalletProvider = repaymentWallet.walletProvider.trim() || '—';
  const paybackWalletName = repaymentWallet.walletName.trim() || '—';
  const paybackWalletNumber = repaymentWallet.walletNumber.trim() || '—';

  const commitmentDateRange = formatInputFinancingDateRange(
    financialStructure.commitmentPaymentStartDate,
    financialStructure.commitmentPaymentEndDate,
  );
  const repaymentDateRange = formatInputFinancingDateRange(
    financialStructure.repaymentStartDate,
    financialStructure.repaymentEndDate,
  );

  return (
    <div className="flex flex-col gap-4 p-4">
      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[16px] bg-[#F8F8F8] px-[24px] py-[14px]">
          <p className="text-[14px] font-medium text-[#989898]">
            This section clearly defines the economics of the package
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={outlineBtn}
              onClick={() => setIsCommitmentDatesOpen(true)}
            >
              Add Start & End Date
            </button>
            <button type="button" className={outlineBtn} onClick={onReconfigure}>
              Reconfigure Package
            </button>
          </div>
        </div>
        <div className="grid gap-6 px-[24px] py-[20px] sm:grid-cols-2 lg:grid-cols-4">
          <DetailField
            label="Total Package Value"
            value={formatInputFinancingCurrency(financialStructure.totalFinancingValue)}
          />
          <DetailField
            label="Commitment (Equity)"
            value={formatEquityPercent(
              financialStructure.commitmentValue,
              financialStructure.totalFinancingValue,
              financialStructure.commitmentPercentage,
            )}
          />
          <DetailField
            label="Repayment Value"
            value={formatInputFinancingCurrency(financialStructure.repaymentValue)}
          />
          <DetailField
            label="Commitment Payment Date"
            value={commitmentDateRange}
            onEdit={() => setIsCommitmentDatesOpen(true)}
          />
        </div>
        <div className="grid gap-6 border-t border-[#efeff3] px-[24px] py-[20px] sm:grid-cols-2 lg:grid-cols-5">
          <DetailField
            label="Repayment Duration"
            value={financialStructure.repaymentPeriod || '—'}
          />
          <DetailField
            label="Repayment Start & End Date"
            value={repaymentDateRange}
            onEdit={() => setIsRepaymentDatesOpen(true)}
          />
          <DetailField label="Repayment Model" value={financialStructure.repaymentModel || '—'} />
          <DetailField label="Produce Type" value={detail.inputTarget || '—'} />
          <DetailField label="Risk Category" value={financialStructure.riskCategory || '—'} />
        </div>
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[16px] bg-[#F8F8F8] px-[24px] py-[12px]">
          <h3 className="text-[16px] font-medium text-[#989898]">Wallet Details</h3>
          <button type="button" className={outlineBtn}>
            Wallet Configuration
          </button>
        </div>
        <div className="grid gap-6 border-t border-[#efeff3] px-[24px] py-[20px] sm:grid-cols-2 lg:grid-cols-3">
          <DetailField label="Payback Wallet" value={paybackWalletProvider} />
          <DetailField label="Wallet Name" value={paybackWalletName} />
          <DetailField label="Wallet Number" value={paybackWalletNumber} />
        </div>
      </section>

      <CommitmentPaymentDatesModal
        isOpen={isCommitmentDatesOpen}
        onClose={() => setIsCommitmentDatesOpen(false)}
        packageId={packageId}
        initialStartDate={financialStructure.commitmentPaymentStartDate}
        initialEndDate={financialStructure.commitmentPaymentEndDate}
        onSuccess={onRefresh}
      />
      <RepaymentDatesModal
        isOpen={isRepaymentDatesOpen}
        onClose={() => setIsRepaymentDatesOpen(false)}
        packageId={packageId}
        initialStartDate={financialStructure.repaymentStartDate}
        initialEndDate={financialStructure.repaymentEndDate}
        onSuccess={onRefresh}
      />
    </div>
  );
};

export default FinancialStructureTab;
