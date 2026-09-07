export interface FarmerDetailDto {
  farmer: {
    id: number;
    belongToBusinessCode: string;
    dateOfBirth: string;
    email: string;
    gender: string;
    lga: string;
    location: string;
    name: string;
    onBoardedOn: string;
    organizationCode: string;
    phoneNumber: string;
    state: string;
    userId: string;
    ward: string;
    highestLevelOfEducation: string;
    yearsInAgric: number;
    valueChainItems: ValueChainItems[];
    nin: string | null;
    bvn: string | null;
    farmerCategory: string;
    isNinVerified: boolean;
    farmerImage: string | null;
    onboardedByUserId: string | null;
    selectedItems: string[] | null;
    cooperativeIds: number[] | null,
    agentIds: number[] | null,
    cooperativeNames: string[] | null,
    cooperativeName: string | null

  };
  cooperatives: {
    name: string,
    location: string,
    state: string,
    lga: string,
    ward: string,
    contactPerson: string | null,
    email: string | null,
    phoneNumber: string | null,
    userId: string,
    id: number,
    belongToBusinessCode: string,
    organizationCode: string | null,
    cooperativeLeaderFirstName: string | null,
    cooperativeLeaderMiddleName: string | null,
    cooperativeLeaderLastName: string | null,
    cooperativeLeaderGender: string | null,
    hasbeenAssignedAgent: boolean,
    onBoardedOn: string,
    isAssignedToAgentId: string,
    totalFarmers: number,
    farmers: null,
    wallet: null,
    onboardedById: string
  }[]

  agents: {
    name: string,
    location: string,
    state: string,
    lga: string,
    ward: string,
    email: string | null,
    phoneNumber: string,
    userId: string,
    id: number,
    belongToBusinessCode: string,
    onBoardedOn: string,
    supervisorUserId: string | null,
    organizationCode: string | null,
    onboardedById: string | null
  }[] | null;
  farmerImage?: {
    id: number;
    imageName: string;
    farmerUserId: string;
    belongToBusinessCode: string;
    organizationCode: string;
    imageKey: string;
  } | null;
  plotDetails: {
    areaInDegrees: string;
    areaInHectare: string;
    areaInSqMetre: string;
    coordinateTakenBy: string;
    createdOn: string;
    coordinateTakenByUserId: string;
    farmLga: string;
    farmLocation: string;
    farmState: string;
    farmWard: string;
    latitude1: string;
    latitude2: string;
    latitude3: string;
    latitude4: string;
    longitude1: string;
    longitude2: string;
    longitude3: string;
    longitude4: string;
    businessCode?: string;
    organizationCode?: string;
    isFarmFlaggedBySystem: boolean;
    flaggedReason: string;
    coordinateOverlapWithFarmerIds: string;
    unflagFarm: boolean;
    farmUnflaggedByUserId: string;
    farmUnflaggedByName: string;
    unflaggedOn: string;
  }[];
  visitations: {
    createdOn: string;
    description: string;
    farmerLabourCost: number;
    inputCost: number;
    inputQuantity: number;
    inputType: string;
    officerName: string;
    otherCost: number;
    recommendation: string;
    supportingImageUrl: string;
    totalCost: string;
    activityType: string;
    farmerTransportCost: number;
  }[];
  repayments: {
    amount: number;
    repaymentDate: string;
    repaymentMode: string;
    repaymentStatus: string;
    repaymentType: string;
    repaymentId: string;
    repaymentAmount: number;
  }[];
  valueChainItems: ValueChainItems[];
}

export interface MembershipInformation {
  membershipId: number,
  membershipName: string,
  joinedOn: string,
  isActive: boolean
}

export interface AgentInformation {
  agentId: number,
  agentName: string,
  agentUserId: string,
  assignedOn: string,
  active: boolean
}

export interface FarmerProfileDto {
  location: {
    state: string;
    lga: string;
    ward: string;
    location: string;
  },
  personalInformation: {
    id: number;
    userId: string;
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string | null;
    bvn: string | null;
    nin: string | null;
    farmerImage: string | null;
    farmerLevel: string;
    isActive: boolean;
    dateRegistered: string;
  },
  wallet: {
    outStandingInputDebt: number,
    nextDuePaymentAmount: number,
    nextDuePaymentDate: string,
    totalWalletBalance: number,
    transactions: unknown[],
    inputObligations: unknown[]
},
  agents: AgentInformation[]
  memberships: MembershipInformation[]
  cooperativeInformation: CooperativeInformation[]

}

export interface FarmerProfileResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: FarmerProfileDto;
}

export interface CooperativeInformation {

  isLeaderAFarmer: boolean;
  memberShipTypeId: number;
  name: string;
  membershipType: string | null;
  location: string;
  state: string;
  lga: string;
  ward: string;
  contactPerson: string;
  email: string;
  phoneNumber: string;
  userId: string;
  id: number;
  tier: string;

}


export interface ValueChainItems {
  typeName: string;
  itemName: string;
}
export type FarmerCredit = {
  farmerId: number;
  businessCode: string;
  organizationCODE: string;
  name: string;
  nin: string;
  phoneNumber?: string;
  cooperativeName?: string;
  score: number;
  riskLevel: string;
  lastUpdated: string;
};

export interface NINVerificationResponse {
  birthCountry: string;
  birthdate: string;
  firstname: string;
  nin: string;
  religion: string;
  surname: string;
  telephoneno: string;
  gender: string;
  middlename: string;
  photo: string;
}

export interface NinValidationResult {
  isValid: boolean;
  message: string;
  rawResponse: unknown;
}

export interface FarmPlotDetails {
  areaInDegrees: string;
  areaInHectare: string;
  areaInSqMetre: string;
  coordinateTakenBy: string;
  createdOn: string;
  coordinateTakenByUserId: string;
  farmLga: string;
  farmLocation: string;
  farmState: string;
  farmWard: string;
  latitude1: string;
  latitude2: string;
  latitude3: string;
  latitude4: string;
  longitude1: string;
  longitude2: string;
  longitude3: string;
  longitude4: string;
  businessCode?: string;
  organizationCode?: string;
  isFarmFlaggedBySystem: boolean;
  flaggedReason: string;
  coordinateOverlapWithFarmerIds: string;
  unflagFarm: boolean;
  farmUnflaggedByUserId: string;
  farmUnflaggedByName: string;
  unflaggedOn: string;
  farmerName: string;
  cooperativeName: string;
  farmerId: number;
  id: number;
}

export const valueChainData = [
  {
    FarmerCategory: "Production",
    ValueChainType: [
      {
        name: "Crop",
        FarmerValueChainItem: [
          { name: "Rice" },
          { name: "Cowpea" },
          { name: "Wheat" },
          { name: "Cassava" },
          { name: "Maize" },
          { name: "Sesame" },
          { name: "Soyabean" },
          { name: "Potatoes" },
          { name: "Garlic" },
          { name: "Sorghum" },
          { name: "Tomatoes" },
          { name: "Cocoa" },
          { name: "Oil Palm" },
          { name: "Ginger" },
          { name: "Yam" },
          { name: "Onion" },
          { name: "Pepper" },
          { name: "Millet" }
        ]
      },
      {
        name: "Animal",
        FarmerValueChainItem: [
          { name: "Goat" },
          { name: "Poultry" },
          { name: "Sheep" },
          { name: "Cow" },
          { name: "Pig" }
        ]
      },
      {
        name: "Aquaculture",
        FarmerValueChainItem: [
          { name: "Artisan Fishery" }
        ]
      }
    ]
  },
  {
    FarmerCategory: "Processing",
    ValueChainType: []
  },
  {
    FarmerCategory: "Both",
    ValueChainType: []
  }
];

export const education = [
  {
    Level: "None",
  },
  {
    Level: "Primary",
  },
  {
    Level: "Secondary",
  },
  {
    Level: "Associate's Degree",
  },
  {
    Level: "Bachelor's Degree",
  },
  {
    Level: "Master's Degree",
  },
  {
    Level: "Doctoral Degree",
  },
  {
    Level: "Professional Degree",
  },

];
export interface ValueChainSelectionDto {
  valueChainType: string;
  items: string[];
}

export interface UserModel {
  id?: string;
  salt?: string;
  phoneNumber: string;
  pin?: string;
  password?: string;
  email?: string;
  userType: string;
  otp?: string;
  confirmPassword?: string;
  confirmPin?: string;
  createdOn?: string;
  createdBy?: string;
  dateModified?: string;
  modifiedBy?: string;
  isActive: boolean;
  shouldVerifyNin: boolean;
  lastLoginDate?: string;
  firstName?: string;
  name?: string;
  middleName?: string;
  lastName?: string;
  location?: string;
  state?: string;
  lga?: string;
  ward?: string;
  gender?: string;
  dateOfBirth?: string;
  bvn?: string;
  nin?: string;
  bankAccount?: string;
  bankName?: string;
  businessCode?: string;
  alias?: string;
  organizationCode?: string;
  farmerCategory?: string;
  yearsInAgric: number;
  highestLevelOfEducation?: string;
  valueChainDto: ValueChainSelectionDto[];
}

export interface NINVerificationResponse {
  status: boolean;
  detail: string;
  response_code: string;
  nin_data: {
    birthcountry: string;
    birthdate: string;
    birthlga: string;
    centralID: string;
    educationallevel: string;
    email: string;
    detail: string;
    response_code: string;
    nin_data: {
      birthcountry: string;
      birthdate: string;
      birthlga: string;
      centralID: string;
      educationallevel: string;
      email: string;
      middlename: string;
      emplymentstatus: string;
      firstname: string;
      nok_address2: string;
      nok_firstname: string;
      nok_lga: string;
      nok_middlename: string;
      nok_postalcode: string;
      nok_state: string;
      nok_surname: string;  
      nok_town: string;
      nspokenlang: string;
      ospokenlang: string;
      pfirstname: string;
      photo: string;
      pmiddlename: string;
      profession: string;
      psurname: string;
      religion: string;
      residence_address: string;
      residence_Town: string;
      residence_lga: string;
      residence_state: string;
      residencestatus: string;
      self_origin_lga: string;
      self_origin_place: string;
      self_origin_state: string;
      signature: string;
      surname: string;
      telephoneno: string;
      title: string;
    },
    verification: {
      status: string;
      reference: string;
    }
  }
}

export interface WalletProviderResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: WalletProviderResponseData[];
}
export interface WalletProviderResponseData {
  businessWalletProviderId: number;
  businessCode: string;
  providerId: number;
  status: number;
  isDefault: boolean;
  walletProvider: WalletProvider;
  parameters: any[];
}
export interface WalletProvider {
  providerId: number;
  code: string;
  name: string;
  status: number;
  walletProviderParameters?: any[];
}

export type GetInputFinancingCategoriesResponse = {
  code: string;
  succeeded: boolean;
  message: string;
  data: {
      id: number;
      categoryName: string;
      description: string | null;
      businessCode: string;
  }[];
}

export interface WalletContext {
  contextType: string;
  contextReferenceId: string;
  isDefault: boolean;
}

export interface WalletListItem {
  id: number;
  userId: string;
  walletProviderId: number;
  providerName: string;
  walletNumber: string;
  walletBalance: number;
  currency: string;
  isActive: boolean;
  belongToBusinessCode: string;
  contexts: WalletContext[];
  createdAt?: string;
  // Optional/fallback fields in case other endpoints reuse this type
  accountName?: string;
  walletType?: string;
  NoOfLlinkedPackages?: number;
}

export interface WalletsResponse {
  code: string;
  succeeded: boolean;
  message: string;
  count: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  data: WalletListItem[];
}

export interface CreateWalletPayload {
  walletProviderCode: string;
  isDefault: boolean;
  phoneNumber: string;
  fullName: string;
  nin: string;
  dob: string;
  transactionPin: string;
}

export interface WalletSummaryResponse {
    totalBalance?: number;
    outstandingInputDebt?: number;
    nextRepaymentDue?: number;
    availableBalance?: number;
    reservedForObligations?: number;
    availableForTransfer?: number;
}

export interface WalletTransactionItem {
  transactionId: number;
  amount: number;
  balanceAfter: number;
  /** Typically `"Debit"` or `"Credit"`; API may return other labels. */
  transactionType: string;
  timestamp: string;
  description: string;
}

export interface WalletTransactionsResponse {
  code: string;
  succeeded: boolean;
  message: string;
  data: WalletTransactionItem[];
  totalPages: number;
  pageSize: number;
  pageNumber: number;
  count: number;
}

export interface NameEnquiryResponse {
  status: string | null;
    message: string;
    statusCode: number;
  data: {
    destinationBankCode: string | null;
    destinationInstitutionCode: string | null;
    accountNumber: string;
    accountName: string;
    phoneNumber: string | null;
    emailAddress: string | null;
    enquiryReference: string | null;
  }
}

export interface InitiateTopUpResponse {
  isSuccess: boolean;
  message: string;
  providerReference: string;
  data: {
    transactionReference: string;
    providerData: {
      reference: string;
      providerReference: string;
      status: string;
    };
  };
}

export interface ValidatePinPayload {
  walletId: number;
  pin: string;
}

export interface ValidatePinResult {
  isValid: boolean;
  token: string | null;
  expiresAt: string | null;
}

export interface UpdatePinPayload {
  walletId: number;
  newPin: string;
  confirmNewPin: string;
  token: string;
}

export interface WalletPinResetOtpResult {
  destination: string;
  expiresAt: string;
}

export interface WalletApiParams {
  businessCode: string;
  env?: string;
  userId?: string;
}

export interface VerifyPinResetOtpPayload {
  otp: string;
}

export type VerifyPinResetOtpResult = ValidatePinResult;

export interface Role {
  roleId: number | string | null;
  roleName: string;
}

export interface FarmerLocation {
  state: string;
  lga: string;
  ward: string;
  location: string;
}

export interface FarmerPersonalInformation {
  id: number;
  userId: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  phoneNumber: string;
  email: string | null;
  bvn: string;
  nin: string;
  farmerImage: string | null;
  farmerLevel: string;
  isActive: boolean;
  dateRegistered: string;
}

export interface CooperativeInformation {
  fullName: string;
  dateAdded: string;
  cooperativeId: number;
  cooperativeName: string;
  onboardedBy: string;
}

export interface FarmerLocation {
  state: string;
  lga: string;
  ward: string;
  location: string;
}

export interface CooperativeInformation {
  fullName: string;
  dateAdded: string;
  cooperativeId: number;
  cooperativeName: string;
  onboardedBy: string;
}

export interface FarmerData {
  location: FarmerLocation;
  personalInformation: FarmerPersonalInformation;
  farms: unknown;
  wallet: unknown;
  activityLogs: unknown;
  agents: unknown[];
  memberships: unknown[];
  cooperativeInformation: CooperativeInformation[];
}

export interface AgentData {
  id: number;
  name: string;
  email: string | null;
  phoneNumber: string;
  userId: string;
  location: string;
  state: string;
  lga: string;
  ward: string;
  belongToBusinessCode: string;
  onBoardedOn: string;
  supervisorUserId: string | null;
  onboardedById: string | null;
  organizationId: number | string | null;
}

export interface MembershipData {
  id: number;
  name: string;
  email: string | null;
  phoneNumber: string;
  userId: string;
  belongToBusinessCode: string;
  location: string;
  state: string;
  lga: string;
  ward: string;
  nin: string | null;
  bvn: string | null;
  contactPerson: string;
  membershipTypeId: number;
  membershipType: string | null;
  isLeaderAFarmer: boolean;
  membershipLeaderFirstName: string;
  membershipLeaderMiddleName: string | null;
  membershipLeaderLastName: string;
  membershipLeaderGender: string;
  hasbeenAssignedAgent: boolean;
  isAssignedToAgentId: number | null;
  agentIds: number[];
  totalFarmers: number;
  farmers: unknown;
  wallet: unknown;
  organizationId: number | string | null;
  onboardedById: string | null;
  tier: string;
  onBoardedOn: string;
  password?: string | null;
  pin?: string | null;
}

export interface UserProfileResponse {
  kyc: unknown;
  userId: string;
  userType: 'Farmer' | 'Agent' | 'MemberShip' | 'Organization';
  name: string | null;
  gender: string | null;
  email: string | null;
  phone: string;
  nin: string | null;
  bvn: string | null;
  dateOfBirth: string | null;
  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  isNinVerified: boolean;
  isBvnVerified: boolean;
  roles: Role[];
  farmer: FarmerData | null;
  agent: AgentData | null;
  membership: MembershipData | null;
  organization: unknown;
}

  
/** Loose envelope shape shared by the /profile/* verification endpoints. */
export interface ProfileVerificationResponse {
  succeeded?: boolean;
  message?: string;
  data?: {
    isValid?: boolean;
    valid?: boolean;
    [key: string]: unknown;
  };
}

export interface WalletWithdrawData {
  isSuccess: boolean;
  message: string;
  providerReference: string | null;
  data: {
    transactionReference?: string;
    reference?: string;
    transactionId?: string;
    updatedBalance?: number;
    providerData?: {
      reference: string;
      providerReference: string;
      status: string;
    };
  } //TODO: Replace 'any'with proovider specific metadata on success
}

export interface InputFinancingDashboardData {
  activePackages: number;
  totalOutstanding: number;
  nextDueDate: string | null;
  totalRepaid: number;
  totalSubscriptions: number;
  pendingApproval: number;
  pendingCommitment: number;
  inputsReleased: number;
  active: number;
}

export type InputFinancingPOV = 'organization' | 'agent' | 'farmer' | 'membership';

/** Shared query params for input-financing APIs that are scoped to an organization. */
export type InputFinancingScopedParams = {
    businessCode: string;
    organizationCode: string;
    activeRole?: string;
};

export enum SubscriberType {
  ALL = 0,
  PENDING_APPROVAL = 1,
  APPROVED = 2,
  PENDING_COMMITMENT = 3,
  PENDING_DISBURSEMENT = 4,
  ACTIVE = 5,
  COMPLETED = 6,
  DEFAULTED = 7,
  REJECTED = 8,
  COMMITMENT_PAID = 9,
  INPUT_RELEASED = 10,
  INPUT_RELEASE_REQUEST = 11,
}

export type GetSubscriptionDetailForInputFinancingResponse = {
  succeeded: boolean;
  message: string;
  data: {
      subscriptionId?: number;
      inputBreakdown: {
          inputName: string;
          quantity: number;
          unitCost: number;
          unitPrice?: number;
          totalCost: number;
      }[] | null;
      additionalCosts?: {
          id?: number;
          name: string;
          amount: number;
      }[] | null;
      /** Legacy alias support for additionalCosts */
      // TODO: remove this once all subscribers have been migrated to the new schema
      additionalCost?: {
          id?: number;
          name: string;
          amount: number;
      }[] | null;
      subscriber: {
          userId?: string;
          name: string;
          phoneNumber?: string;
          type: string;
          agent: string;
          location: string;
          state?: string;
          lga?: string;
          verificationStatus: string;
          enrollmentDate: string;
          package: string;
          warehouseAssigned: string;
          releaseDate?: string;
          completionDate?: string;
          totalDuration?: string;
      };
      package: {
          packageName?: string;
          totalValue: number;
          commitmentRequired: boolean;
          commitmentValue: number;
          repaymentValue: number;
          repaymentDuration: string;
          repaymentModel: string;
          riskCategory: string;
          packageTarget?: string;
          season?: string;
          commitmentPlan?: string;
          repaymentStartDate?: string;
          repaymentEndDate?: string;
      } | null;
      financingSnapshot: {
          totalFinancedValue: number;
          commitmentPaid: number;
          commitmentAmountRequired: number;
          commitmentOutstandingBalance: number;
          repaymentRequired: boolean;
          commitmentRequired: boolean;
          commitmentDaysLeft: number;
          totalRepaidAmount: number;
          totalRepaymentRequired: number;
          totalRepaymentBalance: number;
          repaymentDaysLeft: number;
          repaymentDuration: string;
          repaymentModel: string;
          riskCategory: string;
      };
      repaymentHistory: {
          paymentDate: string;
          amountPaid: number;
          paymentMethod: string;
          recordedBy: string;
      }[];
      commitmentPaymentHistory: {
          paymentDate: string;
          amountPaid: number;
          paymentMethod: string;
          recordedBy: string;
      }[];
      /** Completed-status installment schedule when provided by the API. */
      repaymentBreakdown?: {
          installment: number;
          dueDate: string;
          amount: number;
          gracePeriod: string;
      }[] | null;
      /** Completed-status ledger entries when provided by the API. */
      ledgerHistory?: {
          date: string;
          type: string;
          channel: string;
          amount: number;
          balanceAfter: number;
          receiptUrl?: string | null;
      }[] | null;
  };
  code: string;
  traceId: string | null;
  count: number | null;
  pageNumber: number | null;
  pageSize: number | null;
  totalPages: number | null;
  errors: string | null;
};

export type ActionResponse = {
  succeeded: boolean;
  message: string;
  data: boolean;
  code: string;
  traceId: string;
}

export interface LinkedInputPackageDto {
  packageId: number;
  walletId: number;
  packageName: string;
  activeLoans: number;
  outstandingPortfolio: number;
}

export interface InputObligationItem {
  id: number;
  inputReference: string;
  name: string;
  totalCost: number;
  amountPaid: number;
  remainigBalance: number;
  date: string;
  repaymentProgress: number;
} 

export interface GetWalletLinkedPackagesParams {
  businessCode: string;
  userId?: string;
  env?: string;
  id?: number; // Wallet Id
}

export enum InputFinancingPaymentChannel {
  Wallet = 1,
  OfflineBankTransfer = 2,
  Cash = 3,
  PaymentGateway = 4,
  Produce = 5,
  POS = 6,
}

export interface InitiateCommitmentPaymentForInputFinancingParams {
  businessCode: string;
  subscriptionId: number;
  subscriberUserId: string;
  env?: string;
}

export interface InitiateCommitmentPaymentForInputFinancingPayload {
  amount: number;
  walletProviderId: number;
  walletPin: string;
}

export interface RecordRepaymentProduceDetails {
  organizationProductId: number;
  locationId: number;
  quantityBrought: number;
  grade: string;
  latitude: number;
  longitude: number;
}

export interface RecordRepaymentForInputFinancingParams {
  businessCode: string;
  subscriptionId: number;
  subscriberUserId: string;
  env?: string;
}

export interface RecordRepaymentForInputFinancingPayload {
  amount: number;
  paymentChannel: InputFinancingPaymentChannel;
  walletProviderId?: number;
  produceDetails?: RecordRepaymentProduceDetails;
  reference?: string;
  date?: string;
}

// TODO: type this once the real success-response shape is confirmed — Postman only shows the request here.
export interface InputFinancingPaymentResult {
  reference?: string;
  transactionId?: string;
  updatedBalance?: number;
}

/**
 * -----------------------------------------------------------------------
 * Additions for `src/services/shared` — merge into the existing files.
 *
 * 1. Add the types below to `services/shared/type.ts`.
 * 2. Add the `updateProfile` method below to the `sharedApis` object in
 *    `services/shared/index.ts` (next to the existing `getUserProfile`).
 *
 * `getUserProfile` already exists and matches the real response shape
 * (`{ code, succeeded, message, data: UserProfileResponse }`) — no changes
 * needed there beyond widening `UserProfileResponse` slightly (see below),
 * since the live response includes a couple of top-level fields
 * (`gender`, `dateOfBirth`, `kyc`) the current interface doesn't declare.
 * -----------------------------------------------------------------------
 */

// ---------------------------------------------------------------------
// 1. Types — add to services/shared/type.ts
// ---------------------------------------------------------------------

/**
 * Matches `subAccountType` in POST /api/Business/update-profile.
 * TODO: confirm the exact numeric values with backend — the sample curl
 * only shows `subAccountType: 1`. Kept as `number` in the payload so a
 * wrong guess here doesn't break the request shape.
 */
export enum SubAccountType {
  Farmer = 1,
  Agent = 2,
  Membership = 3,
  Organization = 4,
}

/** Query params for POST /api/Business/update-profile */
export interface UpdateProfileParams {
  userId: string;
  env?: string;
  userType: string; 
}

/**
 * Body for POST /api/Business/update-profile, per the working curl sample.
 * Every field except `subAccountId`, `userId`, and `subAccountType` is
 * optional here so callers can send a partial update (e.g. just the
 * personal-info fields, or just the location fields) without having to
 * round-trip every value the endpoint accepts.
 */
export interface UpdateProfilePayload {
  subAccountId?: number;
  userId: string;
  subAccountType: SubAccountType | number;

  firstName?: string;
  middleName?: string;
  lastName?: string;
  subAccountName?: string;

  email?: string | null;
  phoneNumber?: string;
  dob?: string;
  bvn?: string | null;
  nin?: string | null;
  isNinVerified?: boolean;

  address?: string;
  city?: string;
  alias?: string;

  bankAccount?: string;
  bankName?: string;
  walletCode?: string;

  organizationCode?: string;
  businessId?: number;
  status?: string;
  isMainAccount?: boolean;
  onBoardedOn?: string;
  createdBy?: string;
}

/** Widen the existing UserProfileResponse to match the live payload. */
export interface UserProfileResponseExtra {
  gender?: string | null;
  dateOfBirth?: string | null;
  kyc?: unknown;
}

// ---------------------------------------------------------------------
// 2. API method — add to the `sharedApis` object in services/shared/index.ts
// ---------------------------------------------------------------------

/*
import { UpdateProfileParams, UpdateProfilePayload } from './type';

  ...inside `sharedApis = { ... }`:


*/