import { FarmListItem } from '@/services/agent/type';
import { MembershipFarmerDetailsResponse } from '@/services/membership/type';
import {
  CooperativeInformation,
  FarmerDetailDto,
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

export const mapOrganizationFarmerDetailsToProfile = (
  response: FarmerDetailDto
): FarmerProfileDto => ({
  location: {
    state: response.farmer.state ?? '',
    lga: response.farmer.lga ?? '',
    ward: response.farmer.ward ?? '',
    location: response.farmer.location ?? '',
  },
  personalInformation: {
    id: response.farmer.id,
    userId: response.farmer.userId,
    name: response.farmer.name,
    gender: response.farmer.gender,
    dateOfBirth: response.farmer.dateOfBirth,
    phoneNumber: response.farmer.phoneNumber,
    email: response.farmer.email ?? null,
    bvn: response.farmer.bvn ?? null,
    nin: response.farmer.nin ?? null,
    farmerImage: response.farmer.farmerImage ?? null,
    farmerLevel: 'Farmer',
    isActive: true,
    dateRegistered: response.farmer.onBoardedOn,
  },
  cooperativeInformation: (response.cooperatives ?? []).map(
    (cooperative): CooperativeInformation => ({
      isLeaderAFarmer: cooperative.hasbeenAssignedAgent,
      memberShipTypeId: cooperative.id,
      name: cooperative.name,
      membershipType: null,
      location: cooperative.location,
      state: cooperative.state,
      lga: cooperative.lga,
      ward: cooperative.ward ?? '',
      contactPerson: cooperative.contactPerson ?? '',
      email: cooperative.email ?? '',
      phoneNumber: cooperative.phoneNumber ?? '',
      userId: cooperative.userId,
      id: cooperative.id,
      tier: '',
    })
  ),
});

export const mapOrganizationFarmerFarms = (
  response: FarmerDetailDto
): FarmListItem[] =>
  (response.plotDetails ?? []).map((plot, index) => ({
    farmId: `${plot.coordinateTakenByUserId || 'farm'}-${index + 1}`,
    farmName: plot.farmLocation,
    location: plot.farmLocation,
    state: plot.farmState,
    lga: plot.farmLga,
    landSize: Number(plot.areaInHectare) || undefined,
    mappingStatus: plot.coordinateTakenBy ? 'Mapped' : 'Not Started',
    dateAdded: plot.createdOn,
  }));
