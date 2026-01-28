/* eslint-disable @typescript-eslint/no-explicit-any */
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
  farmerUserId: string;
  fullName: string;
  state: string;
  lga: string;
  cooperativeStatus: string;
  mappingStatus: string;
  dateAdded: string;
  totalLinkedFarmers: number;
  totalMappedFarms: number;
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

export interface GetCooperativesFromAgentResponse {
  
    code: string;
    succeeded: boolean;
    message: string;
    data: CooperativeFromAgent[] | null,
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface CooperativeFromAgent {
  name: string,
  location: string,
  state: string,
  lga: string,
  ward: string,
  contactPerson: string,
  email: string,
  phoneNumber: string,
  userId: string,
  id: number,
  belongToBusinessCode: string,
  organizationCode: null,
  cooperativeLeaderFirstName: null,
  cooperativeLeaderMiddleName: null,
  cooperativeLeaderLastName: null,
  cooperativeLeaderGender: null,
  hasbeenAssignedAgent: false,
  onBoardedOn: string,
  isAssignedToAgentId: null,
  totalFarmers: 1,
  farmers: null,
  wallet: null,
  onboardedById: null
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