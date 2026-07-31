import { farmersByAgent, getMemberships } from '@/services/agent';
import {
  getOrganizationFarmers,
  getOrganizationMemberships,
} from '@/services/organization';
import type { GetPackagesResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import type {
  GetOrganizationFarmersResponse,
  GetOrganizationMembershipsResponse,
} from '@/services/organization/type';

export type SubscriberKind = 'farmer' | 'membership';

/** Unified subscriber option for select dropdowns. */
export type SubscriberSelectOption = {
  userId: string;
  name: string;
};

export type OrganizationFarmerOption = GetOrganizationFarmersResponse['data'][number];
export type OrganizationMembershipOption = GetOrganizationMembershipsResponse['data'][number];
export type InputPackageOption = GetPackagesResponse['data'][number];

const LIST_PAGE_SIZE = 10;
const MAX_LIST_PAGES = 100;

/**
 * Aggregates paginated organization farmers for subscriber selection dropdowns.
 *
 * @param businessCode - Organization business code.
 * @returns Farmer rows from the API.
 */
export const fetchOrganizationFarmersForSelect = async (
  businessCode: string,
): Promise<SubscriberSelectOption[]> => {
  let pageNumber = 1;
  let totalPages = 1;
  const aggregated: OrganizationFarmerOption[] = [];

  do {
    const response = await getOrganizationFarmers({
      businessCode,
      pageNumber,
      pageSize: LIST_PAGE_SIZE,
    });
    if (!response.succeeded) {
      throw new Error(response.message || 'Unable to load farmers.');
    }
    const chunk = Array.isArray(response.data) ? response.data : [];
    aggregated.push(...chunk);
    totalPages =
      typeof response.totalPages === 'number' && response.totalPages > 0
        ? response.totalPages
        : 1;
    pageNumber += 1;
  } while (pageNumber <= totalPages && pageNumber <= MAX_LIST_PAGES);

  return aggregated.map((farmer) => ({
    userId: farmer.userId,
    name: farmer.name,
  }));
};

/**
 * Fetches all organization memberships, aggregating paginated responses.
 *
 * @param businessCode - Organization business code.
 * @returns Membership rows from the API.
 */
export const fetchOrganizationMembershipsForSelect = async (
  businessCode: string,
): Promise<SubscriberSelectOption[]> => {
  let pageNumber = 1;
  let totalPages = 1;
  const aggregated: OrganizationMembershipOption[] = [];

  do {
    const response = await getOrganizationMemberships({
      businessCode,
      pageNumber,
      pageSize: LIST_PAGE_SIZE,
    });
    if (!response.succeeded) {
      throw new Error(response.message || 'Unable to load memberships.');
    }
    const chunk = Array.isArray(response.data) ? response.data : [];
    aggregated.push(...chunk);
    totalPages = response.totalPages > 0 ? response.totalPages : 1;
    pageNumber += 1;
  } while (pageNumber <= totalPages && pageNumber <= MAX_LIST_PAGES);

  return aggregated.map((membership) => ({
    userId: membership.userId,
    name: membership.name,
  }));
};

/**
 * Fetches farmers assigned to the current agent for subscriber selection.
 *
 * @param businessCode - Organization business code.
 * @param agentUserId - Logged-in agent user identifier.
 * @returns Farmer options for select dropdowns.
 */
export const fetchAgentFarmersForSelect = async (
  businessCode: string,
  agentUserId: string,
): Promise<SubscriberSelectOption[]> => {
  let pageNumber = 1;
  let totalPages = 1;
  const aggregated: Array<{ farmerUserId: string; fullName: string }> = [];

  do {
    const response = await farmersByAgent({
      pageSize: LIST_PAGE_SIZE,
      pageNumber,
      userId: agentUserId,
      businessCode,
      startDate: '',
      endDate: '',
      state: '',
      mappingStatus: '',
      cooperativeStatus: '',
    });
    if (!response.succeeded) {
      throw new Error(response.message || 'Unable to load farmers.');
    }
    const chunk = Array.isArray(response.data) ? response.data : [];
    aggregated.push(...chunk);
    totalPages =
      typeof response.totalPages === 'number' && response.totalPages > 0
        ? response.totalPages
        : 1;
    pageNumber += 1;
  } while (pageNumber <= totalPages && pageNumber <= MAX_LIST_PAGES);

  return aggregated.map((farmer) => ({
    userId: farmer.farmerUserId,
    name: farmer.fullName,
  }));
};

/**
 * Fetches memberships managed by the current agent for subscriber selection.
 *
 * @param businessCode - Organization business code.
 * @returns Membership options for select dropdowns.
 */
export const fetchAgentMembershipsForSelect = async (
  businessCode: string,
): Promise<SubscriberSelectOption[]> => {
  const response = await getMemberships({ businessCode });
  if (!response.succeeded) {
    throw new Error(response.message || 'Unable to load memberships.');
  }
  const rows = Array.isArray(response.data) ? response.data : [];
  return rows.map((membership) => ({
    userId: membership.userId,
    name: membership.name,
  }));
};

/**
 * Filters active financing packages compatible with the selected subscriber kind.
 *
 * @param packages - Raw package list from the API.
 * @param kind - Selected subscriber kind (farmer or membership).
 * @returns Active packages whose subscription type allows the selected kind.
 */
export const filterPackagesForSubscriberKind = (
  packages: InputPackageOption[],
  kind: SubscriberKind,
): InputPackageOption[] => {
  const activePackages = packages.filter((pkg) => pkg.isActive);

  return activePackages.filter((pkg) => {
    const normalizedType = pkg.subscriberType.trim().toLowerCase();
    if (kind === 'farmer') {
      return normalizedType.includes('individual') || normalizedType.includes('both');
    }
    return normalizedType.includes('membership') || normalizedType.includes('both');
  });
};
