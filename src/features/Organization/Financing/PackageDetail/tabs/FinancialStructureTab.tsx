import {
  formatEquityPercent,
  formatInputFinancingCurrency,
  formatInputFinancingDate,
} from '@/features/Organization/Financing/utils/inputFinancingHelpers';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type PackageDetail = GetPackagesDetailsResponse['data'];

export interface FinancialStructureTabProps {
  /** Package detail from getInputPackageById */
  detail: PackageDetail;
}

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

const DetailField = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="mb-1 text-[12px] text-[#9ca3af]">{label}</p>
    <p className="text-[14px] font-medium text-[#1e1e1e]">{value}</p>
  </div>
);

/**
 * Financial Structure tab showing package economics and wallet details.
 */
const FinancialStructureTab: React.FC<FinancialStructureTabProps> = ({ detail }) => {
  const { financialStructure } = detail;
  const paybackWallet =
    detail.repaymentWallet != null &&
    typeof detail.repaymentWallet === 'object' &&
    'name' in detail.repaymentWallet
      ? String((detail.repaymentWallet as { name: string }).name)
      : detail.isRepaymentWalletConfigured
        ? 'Configured'
        : '—';

  return (
    <div className="flex flex-col gap-4 p-4">
      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="rounded-t-[16px] bg-[#F8F8F8] px-[24px] py-[14px]">
          <p className="text-[14px] font-medium text-[#989898]">
            This section clearly defines the economics of the package
          </p>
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
            )}
          />
          <DetailField
            label="Repayment Value"
            value={formatInputFinancingCurrency(financialStructure.repaymentValue)}
          />
          <DetailField
            label="Commitment Payment Date"
            value={formatInputFinancingDate(financialStructure.commitmentPaymentStartDate)}
          />
        </div>
        <div className="grid gap-6 border-t border-[#efeff3] px-[24px] py-[20px] sm:grid-cols-2 lg:grid-cols-3">
          <DetailField
            label="Repayment Duration"
            value={financialStructure.repaymentPeriod || '—'}
          />
          <DetailField label="Repayment Model" value={financialStructure.repaymentModel || '—'} />
          <DetailField label="Risk Category" value={financialStructure.riskCategory || '—'} />
        </div>
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-[24px] py-[16px]">
          <h3 className="text-[16px] font-medium text-[#1e1e1e]">Wallet Details</h3>
          <button type="button" className={outlineBtn}>
            Wallet Configuration
          </button>
        </div>
        <div className="border-t border-[#efeff3] px-[24px] py-[20px]">
          <DetailField label="Payback Wallet" value={paybackWallet} />
        </div>
      </section>
    </div>
  );
};

export default FinancialStructureTab;
