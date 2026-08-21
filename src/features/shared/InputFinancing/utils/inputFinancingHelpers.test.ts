import { describe, expect, it } from 'vitest';

import { getRiskLevelTextClass, getSubscriptionStatusNameTone, formatInputFinancingShortDate } from './inputFinancingHelpers';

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
