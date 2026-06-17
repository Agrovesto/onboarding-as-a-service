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

export type OrganizationFarmerOption = GetOrganizationFarmersResponse['data'][number];
export type OrganizationMembershipOption = GetOrganizationMembershipsResponse['data'][number];
export type InputPackageOption = GetPackagesResponse['data'][number];

const LIST_FETCH_PAGE_SIZE = 1000;
const MEMBERSHIP_PAGE_SIZE = 50;
const MAX_MEMBERSHIP_PAGES = 20;

/**
 * Fetches all organization farmers for subscriber selection dropdowns.
 *
 * @param businessCode - Organization business code.
 * @returns Farmer rows from the API.
 */
export const fetchOrganizationFarmersForSelect = async (
  businessCode: string,
): Promise<OrganizationFarmerOption[]> => {
  const response = await getOrganizationFarmers({
    businessCode,
    pageNumber: 1,
    pageSize: LIST_FETCH_PAGE_SIZE,
  });
  if (!response.succeeded) {
    throw new Error(response.message || 'Unable to load farmers.');
  }
  return Array.isArray(response.data) ? response.data : [];
};

/**
 * Fetches all organization memberships, aggregating paginated responses.
 *
 * @param businessCode - Organization business code.
 * @returns Membership rows from the API.
 */
export const fetchOrganizationMembershipsForSelect = async (
  businessCode: string,
): Promise<OrganizationMembershipOption[]> => {
  let pageNumber = 1;
  let totalPages = 1;
  const aggregated: OrganizationMembershipOption[] = [];

  do {
    const response = await getOrganizationMemberships({
      businessCode,
      pageNumber,
      pageSize: MEMBERSHIP_PAGE_SIZE,
    });
    if (!response.succeeded) {
      throw new Error(response.message || 'Unable to load memberships.');
    }
    const chunk = Array.isArray(response.data) ? response.data : [];
    aggregated.push(...chunk);
    totalPages = response.totalPages > 0 ? response.totalPages : 1;
    pageNumber += 1;
  } while (pageNumber <= totalPages && pageNumber <= MAX_MEMBERSHIP_PAGES);

  return aggregated;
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
