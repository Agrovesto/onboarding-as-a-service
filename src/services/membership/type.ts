export interface MembershipDashboardData {
  membership: {
    userId: string;
    membershipId: number;
    name: string;
    membershipType: string;
    status: string;
    dateCreated: string;
    location: string;
  };
  summary: {
    totalFarmers: number;
    totalAgents: number;
    totalFarmSize: number;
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
  farmerLinkHistogram?: Array<{ period?: string; count?: number }>;
  recentActivities?: Array<{ id?: string; message?: string; createdAt?: string }>;
  canAddFarmer?: boolean;
}

export interface MembershipFarmerListItem {
  id: number;
  farmerUserId: string;
  fullName: string;
  state: string | null;
  lga: string | null;
  mappingStatus: string;
  level: string;
  dateAdded: string;
  totalFarms: number;
  landSize: number;
}

/** Single input obligation row from `farmer-details` wallet payload (API field names may vary). */
export interface MembershipFarmerWalletInputObligation {
  inputName?: string;
  name?: string;
  totalCost?: number;
  total?: number;
  amountPaid?: number;
  paid?: number;
  remainingBalance?: number;
  remaining?: number;
  percentRepaid?: number;
  repaymentProgress?: number;
  [key: string]: unknown;
}

/** Wallet block on `MembershipFarmerDetailsResponse` (`/api/v2/memberships/farmer-details`). */
export interface MembershipFarmerWallet {
  outStandingInputDebt: number;
  nextDuePaymentAmount: number;
  nextDuePaymentDate: string;
  totalWalletBalance: number;
  transactions: unknown[];
  inputObligations: MembershipFarmerWalletInputObligation[];
}

export interface MembershipWalletInputObligationRow {
  inputName: string;
  totalCost: number;
  amountPaid: number;
  remainingBalance: number;
  percentRepaid: number;
}

/** Normalized wallet model for membership farmer wallet UI. */
export interface MembershipWalletViewData {
  accountBalance?: number;
  walletProvider?: string;
  outstandingInputDebt?: number;
  nextRepaymentAmount?: number;
  nextRepaymentDueInDays?: number;
  nextDuePaymentDate?: string;
  inputObligations?: MembershipWalletInputObligationRow[];
  transactions?: unknown[];
}

export interface MembershipFarmerDetailsResponse {
  location: {
    state: string;
    lga: string;
    ward: string;
    location: string;
  };
  personalInformation: {
    id: number;
    userId: string;
    name: string;
    gender: string;
    dateOfBirth: string;
    phoneNumber: string;
    email: string;
    bvn: string;
    nin: string;
    farmerImage: string | null;
    farmerLevel: string;
    isActive: boolean;
    dateRegistered: string;
  };
  farms: Array<{
    farmId?: string;
    farmName?: string;
    location?: string;
    state?: string;
    lga?: string;
    landSize?: number;
    mappingStatus?: string;
    documentStatus?: string;
    dateAdded?: string;
    [key: string]: unknown;
  }>;
  wallet?: MembershipFarmerWallet;
  activityLogs?: unknown[];
  agents: Array<{
    agentId: number;
    agentName: string;
    agentUserId: string;
    assignedOn: string;
    active: boolean;
  }>;
  memberships: Array<{
    membershipId: number;
    membershipName: string;
    joinedOn: string;
    isActive: boolean;
  }>;
  cooperativeInformation: unknown[];
}

export interface CreateMembershipFarmerPayload {
  bvn: string;
  nin: string;
  phoneNumber: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  location: string;
  state: string;
  lga: string;
  ward: string;
  farmerCategory: string;
  highestLevelOfEducation: string;
  yearsInAgric: number;
  valueChainDto: Array<{ valueChainType: string; items: string[] }>;
}

export interface MembershipBulkOnboardRowError {
  rowIndex: number;
  phoneNumber?: string | null;
  reason: string;
}

/** Summary returned by membership farmer bulk onboard (field names vary by API version). */
export interface MembershipBulkOnboardSummary {
  totalRows: number;
  succeeded: number;
  failed: number;
  errors: MembershipBulkOnboardRowError[];
}

/**
 * Membership bulk onboard may return the summary at the root or nested under `data`.
 * Older clients also expected `total` / `successful` / string[] errors.
 */
export type MembershipBulkOnboardResponse =
  | MembershipBulkOnboardSummary
  | {
      code?: string;
      succeeded?: boolean;
      message?: string;
      data: MembershipBulkOnboardSummary | {
        total?: number;
        successful?: number;
        failed?: number;
        errors?: Array<string | MembershipBulkOnboardRowError>;
      };
    };

export interface CreateMembershipAgentPayload {
    firstName: string,
 middleName: string,
 lastName: string,
  phoneNumber: string,
 gender: string,
  dateOfBirth: string,
  location: string,
  state: string,
  lga: string,
  ward: string,
   bvn: string,
    nin: string
}

export interface CreateMembershipAgentResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        userId: string;
        agentUserId: string;
        agentId: number;
        requiresProfileCompletion: boolean;
    }
}

export interface MembershipAgentListItem {
code: string;
succeeded: boolean;
message: string | null;
data: Array<{
  id: number;
  agentUserId: string;
    agentName: string;
    phoneNumber: string;
    totalAssignedFarmers: number;
    status: string;
    dateAdded: string;
    state: string;
    lga: string;
  }>;
  count: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
}


export interface MembershipAgentDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
    agentId: number;
    status: string;
    dateRegistered: string;
    fullName: string;
    phoneNumber: string;
    email: string | null;
    agentUserId: string;
    communityName: string | null;
    state: string;
    totalMemberships: number;
    totalFarmers: number;
    totalFarmSize: number;
    farms: number;
    }
}

export interface MembershipAgentFarmerListItem {
    code: string;
    succeeded: boolean;
    message: string;
    data: Array<{   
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
}>;
count: number;
pageSize: number;
pageNumber: number;
totalPages: number;
}

export interface MembershipAssignAgentToFarmerResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
            belongToBusinessCode: string;
            name: string;
            location: string;
            state: string;
            lga: string;
            ward: string;
            phoneNumber: string;
            email: string;
            userId: string;
            id: number;
            onBoardedOn: string;
            gender: string;
            dateOfBirth: string;
                onboardedByUserId: string;
            farmerImage: string | null;
            organizationCode: string | null;
            nin: string | null;
            bvn: string | null;
            farmerCategory: string | null;
            yearsInAgric: number;
            highestLevelOfEducation: string | null;
            isNinVerified: boolean;
            onboardedById: string | null;
            selectedItems: string[] | null;
            valueChainItems: string[] | null;
            cooperativeIds: number[] | null;
            agentIds: number[] | null;
            cooperativeNames: string[] | null;
            cooperativeName: string | null;
            level: string;
        }
}
