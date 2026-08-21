import { farmerApis } from '@/services/farmer';
import { getSubscribersForInputFinancing } from '@/services/organization/input-financing/inputfinancing.service';
import { sharedApis } from '@/services/shared';
import { SubscriberType } from '@/utils/functions/Enums';

/** Overview count metrics derived from subscriber list endpoints. */
export interface InputFinancingOverviewCounts {
  totalSubscribers?: number;
  pendingApproval: number;
  pendingCommitment?: number;
  inputsReleased?: number;
  activeSubscribers?: number;
  activePackages?: number;
  totalOutstanding?: number;
  nextDueDate?: string | null;
  totalRepaid?: number;
}


export const fetchInputFinancingOverviewCounts = async (
  businessCode: string,
): Promise<InputFinancingOverviewCounts> => {
  const response = await farmerApis.getInputFinancingDashboard({ businessCode });

  if (!response.succeeded || !response.data) {
    throw new Error(response.message || 'Failed to fetch dashboard overview');
  }

  const {data} = response;

  return {
    activePackages: data.totalActivePackages ?? 0,
    pendingApproval: data.pendingApproval ?? 0,
    totalOutstanding: data.totalOutstandingBalance ?? 0,
    nextDueDate: data.nextDueDate ?? null,
    totalRepaid: data.totalAmountRepaid ?? 0,
  };
};