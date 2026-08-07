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

export type SubscriberPageResult = {
  rows: SubscriberSelectOption[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
};

const LIST_PAGE_SIZE = 10;

/**
 * Aggregates paginated organization farmers for subscriber selection dropdowns.
 *
 * @param businessCode - Organization business code.
 * @returns Farmer rows from the API.
 */
export const fetchOrganizationFarmersForSelect = async (
  businessCode: string,
  pageNumber = 1,
  pageSize = LIST_PAGE_SIZE,
): Promise<SubscriberPageResult> => {
  const response = await getOrganizationFarmers({
    businessCode,
    pageNumber,
    pageSize,
  });
  if (!response.succeeded) {
    throw new Error(response.message || 'Unable to load farmers.');
  }
  const chunk = Array.isArray(response.data) ? response.data : [];
  const totalPages =
    typeof response.totalPages === 'number' && response.totalPages > 0
      ? response.totalPages
      : 1;

  return {
    rows: chunk.map((farmer) => ({
      userId: farmer.userId,
      name: farmer.name,
    })),
    pageNumber,
    pageSize,
    totalPages,
    hasMore: pageNumber < totalPages,
  };
};

/**
 * Fetches all organization memberships, aggregating paginated responses.
 *
 * @param businessCode - Organization business code.
 * @returns Membership rows from the API.
 */
export const fetchOrganizationMembershipsForSelect = async (
  businessCode: string,
  pageNumber = 1,
  pageSize = LIST_PAGE_SIZE,
): Promise<SubscriberPageResult> => {
  const response = await getOrganizationMemberships({
    businessCode,
    pageNumber,
    pageSize,
  });
  if (!response.succeeded) {
    throw new Error(response.message || 'Unable to load memberships.');
  }
  const chunk = Array.isArray(response.data) ? response.data : [];
  const totalPages = response.totalPages > 0 ? response.totalPages : 1;

  return {
    rows: chunk.map((membership) => ({
      userId: membership.userId,
      name: membership.name,
    })),
    pageNumber,
    pageSize,
    totalPages,
    hasMore: pageNumber < totalPages,
  };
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
  pageNumber = 1,
  pageSize = LIST_PAGE_SIZE,
): Promise<SubscriberPageResult> => {
  const response = await farmersByAgent({
    pageSize,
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
  const totalPages =
    typeof response.totalPages === 'number' && response.totalPages > 0
      ? response.totalPages
      : 1;

  return {
    rows: chunk.map((farmer) => ({
      userId: farmer.farmerUserId,
      name: farmer.fullName,
    })),
    pageNumber,
    pageSize,
    totalPages,
    hasMore: pageNumber < totalPages,
  };
};

/**
 * Fetches memberships managed by the current agent for subscriber selection.
 *
 * @param businessCode - Organization business code.
 * @returns Membership options for select dropdowns.
 */
export const fetchAgentMembershipsForSelect = async (
  businessCode: string,
  pageNumber = 1,
  pageSize = LIST_PAGE_SIZE,
): Promise<SubscriberPageResult> => {
  const response = await getMemberships({ businessCode });
  if (!response.succeeded) {
    throw new Error(response.message || 'Unable to load memberships.');
  }
  const rows = Array.isArray(response.data) ? response.data : [];
  const pageRows = rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  return {
    rows: pageRows.map((membership) => ({
      userId: membership.userId,
      name: membership.name,
    })),
    pageNumber,
    pageSize,
    totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
    hasMore: pageNumber < Math.max(1, Math.ceil(rows.length / pageSize)),
  };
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
