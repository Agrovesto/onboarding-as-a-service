import type { SubscriberType } from '@/utils/functions/Enums';

/** Point-of-view for the Input Financing module. */
export type InputFinancingPov = 'organization' | 'agent' | 'membership';

/** Base route prefix per POV. */
export const INPUT_FINANCING_BASE_PATH: Record<InputFinancingPov, string> = {
  organization: '/organization/input-financing',
  agent: '/agent/input-financing',
  membership: '/membership/input-financing',
};

/**
 * Builds the list page path for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @returns Base input financing route.
 */
export const buildListPath = (pov: InputFinancingPov): string => INPUT_FINANCING_BASE_PATH[pov];

/**
 * Builds the subscriber detail page path for the given POV.
 *
 * @param pov - Organization or agent point of view.
 * @param subscriptionId - Subscription identifier.
 * @param viewType - Subscriber status view type enum value.
 * @returns Full subscriber detail route including query string.
 */
export const buildSubscriberDetailPath = (
  pov: InputFinancingPov,
  subscriptionId: number,
  viewType: SubscriberType,
): string =>
  `${INPUT_FINANCING_BASE_PATH[pov]}/subscriber/${subscriptionId}?viewType=${viewType}`;
