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

export interface FarmerMembershipsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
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
    };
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

export interface FarmerWalletsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        wallets: {
            id: number;
            userId: string;
            walletType: string;
            walletAddress: string;
            walletBalance: number;
            createdAt: string;
        }[];
    };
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
