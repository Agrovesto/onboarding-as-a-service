import { describe, expect, it } from 'vitest';

import { buildCreatePackagePayload } from './buildCreatePackagePayload';
import {
  createInitialCreatePackageForm,
  type CreatePackageFormState,
} from './createPackageTypes';

import { CommitmentType } from '@/utils/functions/Enums';

/**
 * Builds a valid minimal form for payload tests.
 *
 * @param patch - Fields to override on the initial form.
 * @returns Form state suitable for buildCreatePackagePayload.
 */
function buildForm(patch: Partial<CreatePackageFormState> = {}): CreatePackageFormState {
  return {
    ...createInitialCreatePackageForm(),
    name: 'Test Package',
    inputFinancingCategoryId: 1,
    subScriptionType: 1,
    inputTarget: 'Maize',
    inputSeason: '2026 Wet',
    structure: 'monetary',
    monetaryAmount: '100000',
    riskCategory: 1,
    ...patch,
  };
}

describe('buildCreatePackagePayload', () => {
  it('sends null for commitment and repayment fields when those sections are off', () => {
    const payload = buildCreatePackagePayload(
      buildForm({
        commitmentRequired: false,
        repaymentRequired: false,
      }),
    );

    expect(payload.commitmentType).toBeNull();
    expect(payload.commitmentValue).toBeNull();
    expect(payload.paybackWalletId).toBeNull();
    expect(payload.repaymentFrequency).toBeNull();
    expect(payload.repaymentDuration).toBeNull();
    expect(payload.repaymentGracePeriod).toBeNull();
    expect(payload.repaymentModel).toBeNull();
    expect(payload.repaymentValue).toBeNull();
  });

  it('includes commitment and repayment values when those sections are on', () => {
    const payload = buildCreatePackagePayload(
      buildForm({
        commitmentRequired: true,
        commitmentType: CommitmentType.STATIC_FEE,
        commitmentValue: '5000',
        repaymentRequired: true,
        repaymentValue: '10',
        repaymentDuration: 6,
        repaymentFrequency: 1,
        gracePeriod: '2026-06-01',
        paybackWalletId: 42,
        repaymentModel: 1,
      }),
    );

    expect(payload.commitmentType).toBe(CommitmentType.STATIC_FEE);
    expect(payload.commitmentValue).toBe(5000);
    expect(payload.paybackWalletId).toBe(42);
    expect(payload.repaymentFrequency).toBe(1);
    expect(payload.repaymentDuration).toBe(6);
    expect(payload.repaymentGracePeriod).toContain('2026-06-01');
    expect(payload.repaymentModel).toBe(1);
    expect(payload.repaymentValue).toBe(10);
  });

  it('sends null for empty additional cost description', () => {
    const payload = buildCreatePackagePayload(
      buildForm({
        additionalCostsEnabled: true,
        additionalCosts: [
          {
            id: '1',
            name: 'Logistics',
            description: '   ',
            amount: '1000',
            type: 1,
          },
        ],
      }),
    );

    expect(payload.additionalCosts).toHaveLength(1);
    expect(payload.additionalCosts[0]?.description).toBeNull();
    expect(payload.additionalCosts[0]?.name).toBe('Logistics');
  });
});
