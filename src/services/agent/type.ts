
export interface UploadFarmerImage {
  File: string | Blob | null;
  FarmerUserId: string;
}

export interface UploadFarmerImageRequest {
  code: number | null;
  succeeded: boolean;
  message: string;
  data: UploadFarmerImage;
}

export interface MarketDataLog {
  transactionActualDate: string;
  marketDay: string;
  marketName: string;
  marketLocation: string;
  marketState: string;
  marketLga: string;
  collectionOfficerId: string;
  cropSold: string;
  quantityBroughtToMarket: number;
  unitType: number;
  quantitySoldToday: number;  
  cropPricePerUnitSold: number;
  totalPriceSold: number;
  intendedPriceToSellPerUnit: number;  
  modeOfPayment: string;  
  totalTimeSpentInMarket: number;  
  isCropTransportedToMarket: boolean;
  meansOfTransport: string;
  transportCost: number;
  isCropPackaged: boolean;
  packagingType: string;
  costOfPackagingMaterial: number;
  otherCost: number;
  supervisorId: string | null;
  soldCropUnitType: number;
  priceOfLowestUnit: number;
  lowestUnitQuntity:number;
  soldCropUnitTypeName: string |null;
}

export interface UpdateFarmerLocation {
  farmerId: number | null; 
  latitude1: number;
  longitude1: number;
  latitude2: number;
  longitude2: number;
  latitude3: number;
  longitude3: number;
  latitude4: number;
  longitude4: number;
  farmLocation: string;
  farmState: string;
  farmLga: string;
  farmWard: string;
}

export interface SubscriptionInterestRequest{
  farmerUserId: string;
  interestedBundleId : number;
  quantityOfInterest:number;
}

export interface AccountDetails{
  accountNumber: string;
  bankName: string;
  accountName: string;
  reference: string;
  amount:number
}
export interface SubscriptionInteresResponse {
  code: number | null;
  succeeded: boolean;
  message: string;
  data: AccountDetails;
}

export interface Farmers {
  id: number;
  farmerUserId: string;
  fullName: string;
  state: string;
  lga: string;
  cooperativeStatus: string;
  mappingStatus: string;
  dateAdded: string;
  totalLinkedFarmers: number;
  totalMappedFarms: number;
  totalFarms: number;
  totalFarmSizeHectares: number;
}
export interface FarmersResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: Farmers[];
  count: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
}

export interface Cooperatives {
    id: number;
    firstName: string;
    middleName: string;
    lastName: string;
    location: string;
    state: string;
    lga: string;
    ward: string;
    gender: string;
    dateOfBirth: string;
    bvn: string;  
    nin: string;
    farmerCategory: string;
    yearsInAgric: number;
    highestLevelOfEducation: string;
    valueChainDto: ValueChainDto[];
}

export interface ValueChainDto {
    valueChainType: string;
    items: string[];
}

export interface GetMembershipsFromAgentResponse {
  data: {
    code: string;
    succeeded: boolean;
    message: string;
    data: Membership[] | null,
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
  }
}

export interface Membership {
  isLeaderAFarmer: boolean;
  memberShipTypeId: number;
  name: string;
  password: string | null;
  pin: string | null;
  membershipType: string;
  location: string;
  state: string;
  lga: string;
  ward: string | null;
  contactPerson: string;
  email: string;
  phoneNumber: string;
  userId: string;
  id: number;
  belongToBusinessCode: string;
  organizationCode: string | null;
  membershipLeaderFirstName: string | null;
  membershipLeaderMiddleName: string | null;
  membershipLeaderLastName: string | null;
  membershipLeaderGender: string | null;
  hasbeenAssignedAgent: boolean;
  onBoardedOn: string;
  isAssignedToAgentId: string | null;
  totalFarmers: number;
  farmers: null;
  wallet:  null;
  onboardedById: string | null;
  tier: string;
}

export interface AgentDashboard {
  totalCooperatives: number;
  totalFarmers: number;
  totalFarmSizeHectares: number;
  totalFarms: number;
  mappedFarms: number;
  unmappedFarms: number;
  farmersLinkedToCooperatives: number;
  farmersNotLinkedToCooperatives: number;
}
         
/** Inner payload of the membership dashboard API (data property) */
export interface MembershipDashboardData {
  membership: {
    membershipId: number;
    name: string;
    membershipType: string;
    status: string;
    dateCreated: string;
    location: string;
  };
  summary: {
    totalFarmers: number;
    totalFarms: number;
    farmsMapped: number;
    mappingProgressPercentage: number;
  };
  mappingProgress: {
    totalFarms: number;
    completed: number;
    inProgress: number;
    notStarted: number;
  };
}

export interface MembershipDashboard {
  code: string;
  succeeded: boolean;
  message: string;
  data: MembershipDashboardData;
}

/** Membership types */
export interface MembershipType {
  id: number;
  description: string;
  createdBy: string;
  name: string;
}

export interface CreateMembershipPayload {
    memberShipTypeId: number;
    name: string;
    location: string;
    state: string;
    lga: string;
    ward: string;
    email: string;
    phoneNumber: string;
    membershipLeaderFirstName: string;
    membershipLeaderMiddleName: string;
    membershipLeaderLastName: string;
    membershipLeaderGender: string;
  
  }

  export const FARM_DOCUMENT_TYPES = ['LandDocument', 'LandOwnerShip', 'LandLease'] as const;
  export type FarmDocumentType = (typeof FARM_DOCUMENT_TYPES)[number];

  export interface AddFarmPayload {
    ownershipType: string;
    farmName: string;
    farmState: string;
    farmLga: string;
    farmSize: number;
    farmWard: string;
    farmLocation: string;
    sizeInHectares: number;
    documents: File[];
    documentTypes: string[];
    // measurementMode: string;
    sizeInKm: number;
  }

  /** Farm list item for table rows (getFarmerFarm / getAllFarmsByAgent response) */
  export interface FarmListItem {
    farmId?: string;
    farmerId?: string;
    farmerUserId?: string;
    landSize?: number;
    documentStatus?: string;
    mappingStatus?: string;
    dateAdded?: string;
    [key: string]: unknown;
  }

  /** Land document for Farm Details */
  export interface FarmLandDocument {
    documentType?: string;
    documentName?: string;
    documentUrl?: string;
    documentTitle?: string;
    uploadedOn?: string;
    uploadedBy?:string;
    status?: string;
  }

  /** Farm details for View Farm Details page */
  export interface FarmDetailsDto {
    farmId?: string;
    dateAdded?: string;
    addedBy?: string;
    documents?: FarmLandDocument[];
    landDocuments?: FarmLandDocument[];
    latitude?: string;
    longitude?: string;
    farmerName?: string;
    farmerId?: string;
    farmerState?: string;
    farmerLga?: string;
    farmerWard?: string;
    currentMeasurement?: string;
    measurementMode?: string;
    distanceCovered?: string;
    measurementDate?: string;
    mappingStatus?: string;
    coordinates?: {
      latitude?: string;
      longitude?: string;
      order?: number;
    }[];
    measurementDetails?: {
      mappingAccuracy?: null;
      pinnedLongitude?: number;
      pinnedLatitude?: number;
      measuredArea?: number;
      areaUnit?: number;
      measurementMode?: string;
      distanceCovered?: number;
      measurementDate?: string;
    };
    capturedOn?: string;
    capturedBy?: string;
    accuracy?: string | null;
  }