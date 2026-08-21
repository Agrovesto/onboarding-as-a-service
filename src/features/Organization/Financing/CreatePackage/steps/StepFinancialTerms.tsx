import { Calendar, ChevronDown, Plus, Trash2 } from 'lucide-react';

import {
  computeAdditionalCostsTotal,
  computeBasePackageValue,
  computeTotalFinancingValue,
  createEmptyAdditionalCost,
  type CreatePackageAdditionalCost,
  type CreatePackageFormState,
} from '../createPackageTypes';
import {
  COMMITMENT_TYPE_OPTIONS,
  REPAYMENT_FREQUENCY_OPTIONS,
  REPAYMENT_MODEL_OPTIONS,
  RISK_CATEGORY_OPTIONS,
} from '../data/packageSelectOptions';

import { Switch } from '@/components/ui/switch';
import { formatInputFinancingCurrency } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import type { WalletProvider } from '@/services/shared/type';
import { CommitmentType } from '@/utils/functions/Enums';

export interface StepFinancialTermsProps {
  form: CreatePackageFormState;
  onPatch: (patch: Partial<CreatePackageFormState>) => void;
  walletProviders: WalletProvider[];
  walletsLoading: boolean;
}

const FIELD_CLASS =
  'w-full rounded-[12px] border border-[#E4E4E6] bg-white px-3 py-2.5 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669]';

/**
 * Step 3 — financial terms, commitment, repayment, and summary.
 */
const StepFinancialTerms: React.FC<StepFinancialTermsProps> = ({
  form,
  onPatch,
  walletProviders,
  walletsLoading,
}) => {
  const additionalCostTotal = computeAdditionalCostsTotal(form);
  const basePackageValue = computeBasePackageValue(form);
  const totalFinancingValue = computeTotalFinancingValue(form);

  const isPercentageCommitment =
    form.commitmentType === Number(CommitmentType.PERCENTAGE_OF_TOTAL_VALUE);
  const commitmentPercentValue =
    form.commitmentValue === '' ? 0 : Number(form.commitmentValue);

  const handleAddAdditionalCost = (): void => {
    onPatch({
      additionalCosts: [...form.additionalCosts, createEmptyAdditionalCost()],
    });
  };

  const handleUpdateAdditionalCost = (
    costId: string,
    patch: Partial<Pick<CreatePackageAdditionalCost, 'name' | 'amount' | 'description'>>,
  ): void => {
    onPatch({
      additionalCosts: form.additionalCosts.map((cost) =>
        cost.id === costId ? { ...cost, ...patch } : cost,
      ),
    });
  };

  const handleRemoveAdditionalCost = (costId: string): void => {
    onPatch({
      additionalCosts: form.additionalCosts.filter((cost) => cost.id !== costId),
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 w-fit rounded-[48px] border border-[#E4E4E6] bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#9ca3af]">
          Step 3 of 3
        </div>
        <h3 className="text-[16px] font-semibold text-[#1e1e1e]">Financial Structure</h3>
      </div>

      {form.structure === 'physical' ? (
        <div>
          <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="total-package-value">
            Total Package Value
          </label>
          <input
            id="total-package-value"
            type="number"
            min={0}
            value={form.totalPackageValue}
            onChange={(event) => onPatch({ totalPackageValue: event.target.value })}
            placeholder="0.0"
            className={FIELD_CLASS}
          />
          <p className="mt-1 text-[12px] text-[#9ca3af]">
            Leave as 0 to let the system calculate from product values.
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between">
        <span className="text-[14px] text-[#1e1e1e]">Require Commitment?</span>
        <Switch
          checked={form.commitmentRequired}
          onCheckedChange={(checked) => onPatch({ commitmentRequired: checked })}
        />
      </div>

      {form.commitmentRequired ? (
        <>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-type">
              Commitment Type
            </label>
            <select
              id="commitment-type"
              value={form.commitmentType > 0 ? String(form.commitmentType) : ''}
              onChange={({ target: { value } }) => {
                onPatch({ commitmentType: value === '' ? 0 : Number(value) });
              }}
              className={FIELD_CLASS}
            >
              <option value="">Select</option>
              {COMMITMENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {isPercentageCommitment ? (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-[13px] text-[#686868]" htmlFor="commitment-value">
                  Commitment Value (%)
                </label>
                <span className="text-[13px] font-medium text-[#1e1e1e]">
                  {commitmentPercentValue}%
                </span>
              </div>
              <input
                id="commitment-value"
                type="range"
                min={0}
                max={100}
                step={1}
                value={commitmentPercentValue}
                onChange={(event) => onPatch({ commitmentValue: event.target.value })}
                className="w-full accent-[#059669]"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-[#9ca3af]">
                <span>0%</span>
                <span>100%</span>
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="commitment-value">
                Commitment Value
              </label>
              <input
                id="commitment-value"
                type="number"
                min={0}
                value={form.commitmentValue}
                onChange={(event) => onPatch({ commitmentValue: event.target.value })}
                placeholder="0"
                className={FIELD_CLASS}
              />
            </div>
          )}
        </>
      ) : null}

      <div className="flex items-center justify-between">
        <span className="text-[14px] text-[#1e1e1e]">Require Repayment?</span>
        <Switch
          checked={form.repaymentRequired}
          onCheckedChange={(checked) => {
            if (!checked) {
              onPatch({
                repaymentRequired: false,
                repaymentValue: '',
                repaymentDuration: 0,
                repaymentFrequency: 0,
                gracePeriod: '',
                paybackWalletId: 0,
                repaymentModel: 0,
              });
              return;
            }
            onPatch({ repaymentRequired: true });
          }}
        />
      </div>

      {form.repaymentRequired ? (
        <>
          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-value">
              Repayment Value
            </label>
            <input
              id="repayment-value"
              type="number"
              min={0}
              value={form.repaymentValue}
              onChange={(event) => onPatch({ repaymentValue: event.target.value })}
              placeholder="Enter"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-duration">
              Repayment Duration
            </label>
            <input
              id="repayment-duration"
              type="number"
              min={1}
              step={1}
              value={form.repaymentDuration > 0 ? String(form.repaymentDuration) : ''}
              onChange={(event) => {
                const { value } = event.target;
                onPatch({ repaymentDuration: value === '' ? 0 : Number(value) });
              }}
              placeholder="e.g. 6"
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-frequency">
              Repayment Frequency
            </label>
            <select
              id="repayment-frequency"
              value={form.repaymentFrequency > 0 ? String(form.repaymentFrequency) : ''}
              onChange={({ target: { value } }) => {
                onPatch({ repaymentFrequency: value === '' ? 0 : Number(value) });
              }}
              className={FIELD_CLASS}
            >
              <option value="">Select</option>
              {REPAYMENT_FREQUENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="grace-period">
              Grace Period
            </label>
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#9ca3af]" />
              <input
                id="grace-period"
                type="date"
                value={form.gracePeriod}
                onChange={(event) => onPatch({ gracePeriod: event.target.value })}
                className={`${FIELD_CLASS} pl-10 pr-10 ${
                  form.gracePeriod ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'
                }`}
              />
              <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#9ca3af]" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="payback-wallet">
              Payback Wallet
            </label>
            <select
              id="payback-wallet"
              value={form.paybackWalletId > 0 ? String(form.paybackWalletId) : ''}
              onChange={({ target: { value } }) => {
                onPatch({ paybackWalletId: value === '' ? 0 : Number(value) });
              }}
              disabled={walletsLoading}
              className={FIELD_CLASS}
            >
              <option value="">Select</option>
              {walletProviders.map((provider) => (
                <option key={provider.providerId} value={provider.providerId}>
                  {provider.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="repayment-model">
              Repayment Model
            </label>
            <select
              id="repayment-model"
              value={form.repaymentModel > 0 ? String(form.repaymentModel) : ''}
              onChange={({ target: { value } }) => {
                onPatch({ repaymentModel: value === '' ? 0 : Number(value) });
              }}
              className={FIELD_CLASS}
            >
              <option value="">Select</option>
              {REPAYMENT_MODEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : null}

      <div>
        <label className="mb-1 block text-[13px] text-[#686868]" htmlFor="risk-category">
          Risk Category
        </label>
        <select
          id="risk-category"
          value={form.riskCategory > 0 ? String(form.riskCategory) : ''}
          onChange={({ target: { value } }) => {
            onPatch({ riskCategory: value === '' ? 0 : Number(value) });
          }}
          className={FIELD_CLASS}
        >
          <option value="">Select</option>
          {RISK_CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[14px] text-[#1e1e1e]">Additional Costs</span>
        <Switch
          checked={form.additionalCostsEnabled}
          onCheckedChange={(checked) => {
            if (checked && form.additionalCosts.length === 0) {
              onPatch({
                additionalCostsEnabled: true,
                additionalCosts: [createEmptyAdditionalCost()],
              });
              return;
            }
            onPatch({ additionalCostsEnabled: checked });
          }}
        />
      </div>

      {form.additionalCostsEnabled ? (
        <div className="space-y-3">
          {form.additionalCosts.map((cost) => (
            <div
              key={cost.id}
              className="relative rounded-[12px] border border-dashed border-[#e4e4e6] p-3"
            >
              <button
                type="button"
                onClick={() => handleRemoveAdditionalCost(cost.id)}
                className="absolute right-3 top-3 text-[#FF383C] hover:text-[#dc2626]"
                aria-label="Remove additional cost"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="space-y-3 pr-8">
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Title</label>
                  <input
                    type="text"
                    value={cost.name}
                    onChange={(event) =>
                      handleUpdateAdditionalCost(cost.id, { name: event.target.value })
                    }
                    placeholder="Enter cost title"
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Description</label>
                  <input
                    type="text"
                    value={cost.description}
                    onChange={(event) =>
                      handleUpdateAdditionalCost(cost.id, { description: event.target.value })
                    }
                    placeholder="Optional description"
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] text-[#686868]">Cost</label>
                  <input
                    type="number"
                    min={0}
                    value={cost.amount}
                    onChange={(event) =>
                      handleUpdateAdditionalCost(cost.id, { amount: event.target.value })
                    }
                    placeholder="Enter amount"
                    className={FIELD_CLASS}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={handleAddAdditionalCost}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#059669] hover:text-[#047857]"
          >
            <Plus className="h-4 w-4" />
            Add more
          </button>
        </div>
      ) : null}

      <div className="rounded-[12px] border border-[#efeff3] bg-white p-4">
        <h4 className="mb-3 text-[14px] font-semibold text-[#1e1e1e]">Summary</h4>
        <div className="space-y-2 text-[13px]">
          <div className="flex items-center justify-between text-[#686868]">
            <span>Product value</span>
            <span className="text-[#1e1e1e]">{formatInputFinancingCurrency(basePackageValue)}</span>
          </div>
          <div className="flex items-center justify-between text-[#686868]">
            <span>Additional cost</span>
            <span className="text-[#1e1e1e]">
              {formatInputFinancingCurrency(additionalCostTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#efeff3] pt-2 font-semibold text-[#1e1e1e]">
            <span>Total package value</span>
            <span>{formatInputFinancingCurrency(totalFinancingValue)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StepFinancialTerms;
