import { FarmListItem } from '@/services/agent/type';
import { MembershipFarmerDetailsResponse } from '@/services/membership/type';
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


