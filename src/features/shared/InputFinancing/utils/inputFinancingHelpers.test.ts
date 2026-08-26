import { describe, expect, it } from 'vitest';

import {
  formatEquityPercent,
  formatInputFinancingShortDate,
  getRiskLevelTextClass,
  getSubscriptionStatusNameTone,
  normalizeRepaymentScheduleStatus,
  resolveRepaymentScheduleStatusLabel,
} from './inputFinancingHelpers';

describe('getSubscriptionStatusNameTone', () => {
  it('maps API subscription status names to badge tones', () => {
    expect(getSubscriptionStatusNameTone('Paid')).toBe('paid');
    expect(getSubscriptionStatusNameTone('Partial')).toBe('partial');
    expect(getSubscriptionStatusNameTone('Unpaid')).toBe('inactive');
    expect(getSubscriptionStatusNameTone('Active')).toBe('active');
    expect(getSubscriptionStatusNameTone('Completed')).toBe('active');
    expect(getSubscriptionStatusNameTone('Pending Approval')).toBe('inactive');
  });
});

describe('getRiskLevelTextClass', () => {
  it('colors Low, Medium, and High risk labels', () => {
    expect(getRiskLevelTextClass('Low')).toBe('font-medium text-[#16A34A]');
    expect(getRiskLevelTextClass('Medium')).toBe('font-medium text-[#F59E0B]');
    expect(getRiskLevelTextClass('High')).toBe('font-medium text-[#DC2626]');
    expect(getRiskLevelTextClass('')).toBe('text-[#1e1e1e]');
  });
});

describe('formatInputFinancingShortDate', () => {
  it('formats ISO dates without a comma', () => {
    expect(formatInputFinancingShortDate('2026-01-20')).toBe('20 Jan 2026');
    expect(formatInputFinancingShortDate(undefined)).toBe('—');
  });
});

describe('formatEquityPercent', () => {
  it('formats commitmentValue as Naira and commitmentPercentage as percent', () => {
    expect(formatEquityPercent(30, 5)).toMatch(/\(5%\)$/);
    expect(formatEquityPercent(30, 5.0)).toContain('(5%)');
  });

  it('returns currency only when commitmentPercentage is omitted', () => {
    expect(formatEquityPercent(90)).not.toContain('%');
  });
});

describe('normalizeRepaymentScheduleStatus', () => {
  it('normalizes string and numeric statuses without throwing', () => {
    expect(normalizeRepaymentScheduleStatus('Paid')).toBe('paid');
    expect(normalizeRepaymentScheduleStatus(1)).toBe('1');
    expect(normalizeRepaymentScheduleStatus(undefined)).toBe('');
  });
});

describe('resolveRepaymentScheduleStatusLabel', () => {
  it('derives Paid, Partial, and Pending from amounts', () => {
    expect(
      resolveRepaymentScheduleStatusLabel({ outstandingAmount: 0, amountPaid: 71.42 }),
    ).toBe('Paid');
    expect(
      resolveRepaymentScheduleStatusLabel({ outstandingAmount: 30, amountPaid: 41.42 }),
    ).toBe('Partial');
    expect(
      resolveRepaymentScheduleStatusLabel({ outstandingAmount: 71.42, amountPaid: 0 }),
    ).toBe('Pending');
  });
});
