import { describe, expect, it } from 'vitest';

import { getSubscriberListCellValue } from './subscriberListTableCells';

import type { GetSubscribersForInputFinancingResponse } from '@/services/organization/input-financing/inputfinancing.service.types';

type SubscriberRow = GetSubscribersForInputFinancingResponse['data'][number];

const buildRow = (overrides: Partial<SubscriberRow> = {}): SubscriberRow => ({
  roi: 0,
  packageId: 1,
  subscriptionId: 1,
  subscriberUserId: 'user-1',
  subscriberName: 'Adebayo Kolade',
  subscriptionType: 1,
  subscriptionTypeName: 'Individual',
  riskLevel: '',
  createdBy: '',
  location: '',
  packageName: 'Poultry Feed',
  repaymentMethod: '',
  commitmentBalance: 6000,
  commitmentValue: 90000,
  totalFinancingValue: 0,
  subscribedOn: '',
  rejectedOn: '',
  commitmentStatus: 'Partial',
  subscriptionStatus: '',
  subscriptionStatusName: 'Partial',
  commitment: null,
  repayment: null,
  totalRepaymentValue: 0,
  repaymentBalance: 0,
  commitmentPaid: 84000,
  commitmentDaysLeft: 14,
  ...overrides,
});

describe('getSubscriberListCellValue', () => {
  it('maps organization pending-commitment columns from the list row', () => {
    const row = buildRow({
      approvedOn: '2026-08-25T14:38:15.2321953+00:00',
    });

    expect(getSubscriberListCellValue('commitment', row)).toBe('₦90,000');
    expect(getSubscriberListCellValue('commitmentPaid', row)).toBe('₦84,000');
    expect(getSubscriberListCellValue('commitmentBalance', row)).toBe('₦6,000');
    expect(getSubscriberListCellValue('days', row)).toBe('14');
    expect(getSubscriberListCellValue('status', row)).toBe('Partial');
    expect(getSubscriberListCellValue('approvedOn', row)).toBe('25 Aug, 2026');
  });

  it('shows a dash when approved on is missing', () => {
    const row = buildRow({ approvedOn: undefined });
    expect(getSubscriberListCellValue('approvedOn', row)).toBe('—');
  });

  it('shows a dash when commitment days remaining are missing', () => {
    const row = buildRow({ commitmentDaysLeft: undefined });
    expect(getSubscriberListCellValue('days', row)).toBe('—');
  });

  it('maps organization active columns from the list row', () => {
    const row = buildRow({
      totalFinancingValue: 450000,
      totalRepaymentValue: 210000,
      repaymentBalance: 210000,
      recoveryRate: 47,
      nextDueDate: '2026-03-15',
      riskLevel: 'Low',
    });

    expect(getSubscriberListCellValue('totalFinancing', row)).toBe('₦450,000');
    expect(getSubscriberListCellValue('totalRepaid', row)).toBe('₦210,000');
    expect(getSubscriberListCellValue('outstandingBalance', row)).toBe('₦210,000');
    expect(getSubscriberListCellValue('recovery', row)).toBe('47%');
    expect(getSubscriberListCellValue('nextDue', row)).toBe('15 Mar, 2026');
    expect(getSubscriberListCellValue('riskLevel', row)).toBe('Low');
  });

  it('derives recovery from repaid over financed when recoveryRate is missing', () => {
    const row = buildRow({
      totalFinancingValue: 450000,
      totalRepaymentValue: 210000,
      recoveryRate: undefined,
    });

    expect(getSubscriberListCellValue('recovery', row)).toBe('47%');
  });

  it('shows a dash when next due date is missing', () => {
    const row = buildRow({ nextDueDate: undefined });
    expect(getSubscriberListCellValue('nextDue', row)).toBe('—');
  });

  it('maps organization completed columns from the list row', () => {
    const row = buildRow({
      totalFinancingValue: 450000,
      totalRepaymentValue: 450000,
      completedOn: '2026-01-20',
      repaymentDuration: '6 Months',
      agent: 'Ibrahim Adebimpe',
    });

    expect(getSubscriberListCellValue('totalFinancing', row)).toBe('₦450,000');
    expect(getSubscriberListCellValue('totalRepaid', row)).toBe('₦450,000');
    expect(getSubscriberListCellValue('completedOn', row)).toBe('20 Jan 2026');
    expect(getSubscriberListCellValue('duration', row)).toBe('6 Months');
    expect(getSubscriberListCellValue('agent', row)).toBe('Ibrahim Adebimpe');
  });

  it('falls back to createdBy when agent is missing', () => {
    const row = buildRow({ agent: undefined, createdBy: 'Ibrahim Adebimpe' });
    expect(getSubscriberListCellValue('agent', row)).toBe('Ibrahim Adebimpe');
  });

  it('maps organization defaulted columns from the list row', () => {
    const row = buildRow({
      totalFinancingValue: 450000,
      repaymentBalance: 310000,
      totalRepaymentValue: 140000,
      daysOverdue: 65,
      recoveryRate: 31,
      riskLevel: 'High',
      agent: 'Ibrahim Adebimpe',
    });

    expect(getSubscriberListCellValue('totalFinancing', row)).toBe('₦450,000');
    expect(getSubscriberListCellValue('outstandingBalance', row)).toBe('₦310,000');
    expect(getSubscriberListCellValue('daysOverdue', row)).toBe('65');
    expect(getSubscriberListCellValue('recovery', row)).toBe('31%');
    expect(getSubscriberListCellValue('riskLevel', row)).toBe('High');
    expect(getSubscriberListCellValue('agent', row)).toBe('Ibrahim Adebimpe');
  });

  it('shows a dash when days overdue are missing', () => {
    const row = buildRow({ daysOverdue: undefined });
    expect(getSubscriberListCellValue('daysOverdue', row)).toBe('—');
  });
});
