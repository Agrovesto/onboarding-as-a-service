export interface FarmerDashboardResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
            totalFarms: number;
            totalWalletBalance: number;
            totalInputReceived: number;
            outstandingInputDebt: number;
            notMapped: number;
                inProgressFarms: number;
                completedFarms: number;
            }
}

/** API may return `data` as a membership array or as `{ memberships: [...] }`. */
export interface FarmerMembershipsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data:
        | {
            memberships: {
                id: number;
                userId: string;
                membershipId: number;
                name: string;
                membershipType: string;
                status: string;
                dateCreated: string;
                location: string;
            }[];
        }
        | {
            id: number;
            userId: string;
            membershipId: number;
            name: string;
            membershipType: string;
            status: string;
            dateCreated: string;
            location: string;
        }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}
    
export interface FarmerMembershipDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        membership: {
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
        farmerLinkHistogram: {
            period: string;
            count: number;
        }[];
    }
}

/** Context row on a farmer wallet (e.g. Personal + default flag). */
export interface FarmerWalletContext {
    contextType: string;
    contextReferenceId: string;
    isDefault: boolean;
}

/** Single wallet row from GET /api/v2/farmer/wallets. */
export interface FarmerWalletListItem {
    id: number;
    userId: string;
    walletProviderId: number;
    providerName: string;
    walletNumber: string;
    walletBalance: number;
    currency: string;
    isActive: boolean;
    belongToBusinessCode: string;
    contexts: FarmerWalletContext[];
    /** Present on some API versions; omit when not returned. */
    createdAt?: string;
    walletType?: string;
}

/** Full envelope for farmer wallets list API. */
export interface FarmerWalletsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: FarmerWalletListItem[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

/** Body for POST /api/v2/farmer/create-wallet (camelCase for ASP.NET Core JSON). */
export interface CreateFarmerWalletPayload {
  walletProviderCode: string;
  isDefault: boolean;
  phoneNumber: string;
  fullName: string;
  nin: string;
  dob: string;
  transactionPin: string;
}

/** Wallet summary for farmer wallet page (total balance, outstanding debt, next repayment) */
export interface FarmerWalletSummaryResponse {
    totalBalance?: number;
    outstandingInputDebt?: number;
    nextRepaymentDue?: number;
    availableBalance?: number;
    reservedForObligations?: number;
    availableForTransfer?: number;
}

export interface FarmerAgentsResponse {
    code: string;
    succeeded: boolean;
    message: string;
        data: {
            id: number;
            agentUserId: string;
            agentName: string;
            phoneNumber: string;
            totalAssignedFarmers: number;
            status: string;
            dateAdded: string;
            state: string;
            lga: string;
        }[];
        count: number;
        pageSize: number;
        pageNumber: number;
        totalPages: number;
    };

export interface FarmListItem {
    farmState: string;
    farmLga: string;
    farmWard: string;
    farmLocation: string;
    farmId: string;
    farmName: string;
    landSize: number;
    documentStatus?: string;
    mappingStatus?: string;
    dateAdded?: string;
}

export interface FarmerFarmsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        farms: FarmListItem[];
    };
}

export interface FarmerFarmDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        farmId: number;
        dateAdded: string;
        addedBy: string | null;
        addedById: string;
        addedByType: string;
        mappingStatus: string;
        capturedOn: string;
        capturedBy: string | null;
        capturedByType: string;
        capturedById: string;
        accuracy: string | null;
        documents: null;
        coordinates: {
            latitude: number;
            longitude: number;
            order: number;
        }[];
            measurementDetails: {
                mappingAccuracy: string | null;
                pinnedLongitude: number;
                pinnedLatitude: number;
                measuredArea: number;
                areaUnit: number;
                measurementMode: string;
                distanceCovered: number;
                measurementDate: string;
            };
    };
}

export interface WalletProvidersResponse {
    code: string | null;
    succeeded: boolean;
    message: string | null;
    data: BusinessWalletProviderRow[];
}

/** Business-scoped wallet provider assignment from `/api/lov/wallet/provider`. */
export interface BusinessWalletProviderRow {
    businessWalletProviderId: number;
    businessCode: string;
    providerId: number;
    status: number;
    isDefault: boolean;
    walletProvider: WalletProviders;
    parameters: unknown[];
}

export interface WalletProviders {
    providerId: number;
    code: string;
    name: string;
    status: number;
    walletProviderParameters: null | [];
}


export interface InputObligationItem {
    id: number;
    /** Subscription id when the API returns it separately from `id`. */
    subscriptionId?: number;
    inputReference: string;
    name: string;
    totalCost: number;
    amountPaid: number;
    remainingBalance: number;
    date: string;
    repaymentProgress: number;
} 

export interface InputFinancingDashboardData {
    totalFinancedValue: number;
    totalAmountRepaid: number;
    totalCommitted: number;
    totalOutstandingBalance: number;
    recoveryRate: number;
    totalActivePackages: number;
    // Optional fields mapped for UI compatibility when backend provides them
    pendingApproval?: number;
    nextDueDate?: string | null;
}