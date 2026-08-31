import { describe, expect, it } from 'vitest';

import { getSubscriberTableColumns } from './subscriberTableConfig';

describe('getSubscriberTableColumns', () => {
  it('uses the organization pending-approval column set', () => {
    const columnIds = getSubscriberTableColumns('organization', 'pending-approval').map(
      (column) => column.id,
    );

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'createdBy',
      'location',
      'package',
      'commitment',
      'totalFinancing',
      'dateSubmitted',
      'status',
      'action',
    ]);
  });

  it('keeps the shorter agent pending-approval column set', () => {
    const columnIds = getSubscriberTableColumns('agent', 'pending-approval').map(
      (column) => column.id,
    );

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'commitment',
      'action',
    ]);
  });

  it('uses the organization pending-commitment column set', () => {
    const columns = getSubscriberTableColumns('organization', 'pending-commitment');

    expect(columns.map((column) => column.id)).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'commitment',
      'commitmentPaid',
      'commitmentBalance',
      'status',
      'days',
      'approvedOn',
      'action',
    ]);
    expect(columns.map((column) => column.label)).toEqual([
      'S/n',
      'Subscriber Name',
      'Type',
      'Package',
      'Required',
      'Paid',
      'Balance',
      'Status',
      'Days',
      'Approved on',
      'Action',
    ]);
  });

  it('keeps the shorter agent pending-commitment column set', () => {
    const columnIds = getSubscriberTableColumns('agent', 'pending-commitment').map(
      (column) => column.id,
    );

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'commitment',
      'commitmentPaid',
      'approvedOn',
      'action',
    ]);
  });

  it('uses the organization active column set', () => {
    const columns = getSubscriberTableColumns('organization', 'active');

    expect(columns.map((column) => column.id)).toEqual([
      'sn',
      'subscriberName',
      'package',
      'totalFinancing',
      'totalRepaid',
      'outstandingBalance',
      'recovery',
      'nextDue',
      'riskLevel',
      'action',
    ]);
    expect(columns.map((column) => column.label)).toEqual([
      'S/n',
      'Subscriber Name',
      'Package',
      'Financed',
      'Repaid',
      'Outstanding',
      'Recovery',
      'Next Due',
      'Risk',
      'Action',
    ]);
  });

  it.skip('keeps the agent active column set — Agent Active tab temporarily disabled', () => {
    const columnIds = getSubscriberTableColumns('agent', 'active').map((column) => column.id);

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'inputValue',
      'totalRepayable',
      'outstandingBalance',
      'riskLevel',
      'action',
    ]);
  });

  it('uses the organization completed column set', () => {
    const columns = getSubscriberTableColumns('organization', 'completed');

    expect(columns.map((column) => column.id)).toEqual([
      'sn',
      'subscriberName',
      'package',
      'totalFinancing',
      'totalRepaid',
      'completedOn',
      'duration',
      'agent',
      'action',
    ]);
    expect(columns.map((column) => column.label)).toEqual([
      'S/n',
      'Subscriber Name',
      'Package',
      'Financed',
      'Repaid',
      'Completed On',
      'Duration',
      'Agent',
      'Action',
    ]);
  });

  it('keeps the agent completed column set', () => {
    const columnIds = getSubscriberTableColumns('agent', 'completed').map((column) => column.id);

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'inputValue',
      'totalRepaid',
      'recoveryMethod',
      'duration',
      'roi',
      'action',
    ]);
  });

  it('uses the organization defaulted column set', () => {
    const columns = getSubscriberTableColumns('organization', 'defaulted');

    expect(columns.map((column) => column.id)).toEqual([
      'sn',
      'subscriberName',
      'package',
      'totalFinancing',
      'outstandingBalance',
      'daysOverdue',
      'recovery',
      'riskLevel',
      'agent',
      'action',
    ]);
    expect(columns.map((column) => column.label)).toEqual([
      'S/n',
      'Subscriber Name',
      'Package',
      'Financed',
      'Outstanding',
      'Days Overdue',
      'Recovery',
      'Risk',
      'Agent',
      'Action',
    ]);
  });

  it('uses the agent pending-disbursement column set', () => {
    const columnIds = getSubscriberTableColumns('agent', 'pending-disbursement').map(
      (column) => column.id,
    );

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'package',
      'inputValue',
      'totalRepayable',
      'outstandingBalance',
      'riskLevel',
      'action',
    ]);
  });

  it('uses the organization input-release-request column set', () => {
    const columnIds = getSubscriberTableColumns('organization', 'input-release-request').map(
      (column) => column.id,
    );

    expect(columnIds).toEqual([
      'sn',
      'subscriberName',
      'type',
      'createdBy',
      'location',
      'package',
      'commitment',
      'totalFinancing',
      'dateSubmitted',
      'status',
      'action',
    ]);
  });
});
