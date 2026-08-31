import {
  getSubscribersForInputFinancing,
  type GetSubscribersForInputFinancingScopedParams,
} from '@/services/organization/input-financing/inputfinancing.service';
import { SubscriberType } from '@/utils/functions/Enums';

/** Overview count metrics derived from subscriber list endpoints. */
export interface InputFinancingOverviewCounts {
  totalSubscribers: number;
  pendingApproval: number;
  pendingCommitment: number;
  inputsReleased: number;
  // activeSubscribers: number; // TODO: re-enable when Agent Active tab returns
}

const OVERVIEW_VIEW_TYPES: SubscriberType[] = [
  SubscriberType.ALL,
  SubscriberType.PENDING_APPROVAL,
  SubscriberType.PENDING_COMMITMENT,
  SubscriberType.INPUT_RELEASED,
  // SubscriberType.ACTIVE,
];

/**
 * Resolves a subscriber count from an API response, preferring the `count` field.
 *
 * @param response - Subscribers list API response.
 * @returns Resolved count value.
 */
const resolveSubscriberCount = (response: {
  count?: number;
  data?: unknown[];
}): number => {
  if (typeof response.count === 'number') {
    return response.count;
  }
  return Array.isArray(response.data) ? response.data.length : 0;
};

/**
 * Fetches overview subscriber counts for the Input Financing dashboard.
 *
 * Derives counts client-side by calling `getSubscribersForInputFinancing` in parallel
 * for each relevant viewType.
 *
 * @param scopedParams - Scoped get-subscribers params (business, org, role).
 * @returns Overview count metrics for the dashboard cards.
 * @throws When any underlying API request fails unexpectedly.
 */
export const fetchInputFinancingOverviewCounts = async (
  scopedParams: GetSubscribersForInputFinancingScopedParams,
): Promise<InputFinancingOverviewCounts> => {
  const responses = await Promise.all(
    OVERVIEW_VIEW_TYPES.map((viewType) =>
      getSubscribersForInputFinancing({ ...scopedParams, viewType }),
    ),
  );

  const [
    totalResponse,
    pendingApprovalResponse,
    pendingCommitmentResponse,
    inputsReleasedResponse,
  ] = responses;

  return {
    totalSubscribers: resolveSubscriberCount(totalResponse),
    pendingApproval: resolveSubscriberCount(pendingApprovalResponse),
    pendingCommitment: resolveSubscriberCount(pendingCommitmentResponse),
    inputsReleased: resolveSubscriberCount(inputsReleasedResponse),
    // activeSubscribers: resolveSubscriberCount(activeResponse),
  };
};
