import moment from 'moment';

import { FarmListItem } from '@/services/agent/type';
import type {
  MembershipFarmerDetailsResponse,
  MembershipFarmerWallet,
  MembershipFarmerWalletInputObligation,
  MembershipWalletInputObligationRow,
  MembershipWalletViewData,
} from '@/services/membership/type';
import {
  CooperativeInformation,
  FarmerProfileDto,
} from '@/services/shared/type';

export const mapMembershipFarmerDetailsToProfile = (
  response: MembershipFarmerDetailsResponse
): FarmerProfileDto => ({
  location: response.location,
  personalInformation: response.personalInformation,
  cooperativeInformation: (response.cooperativeInformation ?? []) as CooperativeInformation[],
  agents: response.agents,
  memberships: response.memberships,
  wallet: {
    outStandingInputDebt: 0,
    nextDuePaymentAmount: 0,
    nextDuePaymentDate: '',
    totalWalletBalance: 0,
    transactions: [],
    inputObligations: []
  }
});

export const mapMembershipFarms = (
  response: MembershipFarmerDetailsResponse
): FarmListItem[] =>
  (response.farms || []).map((farm) => ({
    farmId: farm.farmId ?? undefined,
    farmName: farm.farmName ?? undefined,
    location: farm.location ?? undefined,
    state: farm.state ?? undefined,
    lga: farm.lga ?? undefined,
    landSize: farm.landSize,
    mappingStatus: farm.mappingStatus,
    documentStatus: farm.documentStatus,
    dateAdded: farm.dateAdded ?? undefined,
  }));

const parseNumberField = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

const mapWalletObligationRow = (
  item: MembershipFarmerWalletInputObligation,
): MembershipWalletInputObligationRow | null => {
  let inputName = '';
  if (typeof item.inputName === 'string') {
    inputName = item.inputName;
  } else if (typeof item.name === 'string') {
    inputName = item.name;
  }
  const totalCost = parseNumberField(item.totalCost ?? item.total) ?? 0;
  const amountPaid = parseNumberField(item.amountPaid ?? item.paid) ?? 0;
  const remainingBalance =
    parseNumberField(item.remainingBalance ?? item.remaining) ?? Math.max(0, totalCost - amountPaid);
  let percentRepaid = parseNumberField(item.percentRepaid ?? item.repaymentProgress) ?? 0;
  if (percentRepaid === 0 && totalCost > 0) {
    percentRepaid = Math.round((amountPaid / totalCost) * 100);
  }
  if (!inputName) {
    return null;
  }
  return { inputName, totalCost, amountPaid, remainingBalance, percentRepaid };
};

const daysUntilDate = (isoDate: string | undefined | null): number | undefined => {
  if (!isoDate || typeof isoDate !== 'string') {
    return undefined;
  }
  const due = moment(isoDate).startOf('day');
  if (!due.isValid()) {
    return undefined;
  }
  const today = moment().startOf('day');
  return due.diff(today, 'days');
};

/** Maps `farmer-details` `wallet` object into the membership wallet tab view model. */
export const mapMembershipWalletToViewData = (
  wallet: MembershipFarmerWallet | undefined | null,
): MembershipWalletViewData | null => {
  if (wallet == null) {
    return null;
  }

  const inputObligations = Array.isArray(wallet.inputObligations)
    ? wallet.inputObligations
      .map(mapWalletObligationRow)
      .filter((row): row is MembershipWalletInputObligationRow => row != null)
    : [];

  const nextDuePaymentDate =
    typeof wallet.nextDuePaymentDate === 'string' ? wallet.nextDuePaymentDate : '';

  return {
    accountBalance: wallet.totalWalletBalance,
    outstandingInputDebt: wallet.outStandingInputDebt,
    nextRepaymentAmount: wallet.nextDuePaymentAmount,
    nextDuePaymentDate: nextDuePaymentDate || undefined,
    nextRepaymentDueInDays: daysUntilDate(nextDuePaymentDate),
    inputObligations: inputObligations.length > 0 ? inputObligations : undefined,
    transactions: Array.isArray(wallet.transactions) ? wallet.transactions : [],
  };
};


