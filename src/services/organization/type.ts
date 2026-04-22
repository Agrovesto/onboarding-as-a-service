export interface OrganizationProfilePayload {
    companyType: string; // Business(1),LLC(2), PLC(3), NGO(4)
    roleInOrganization: string; // Admin, Director, COO, CEO, CTO
    contactEmail: string; // same as email used for create-account
    companyEmail: string;
    companyName: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    stateId: number;
    lgaId: number;
    companyAddress: string;
    cacNumber?: string;
}


export interface CreateOrganizationRolePayload {
    roleName: string;
    description: string;
}
export interface CreateOrganizationRoleResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        organizationId: number;
        roleName: string;
        description: string;
        businessCode: string;
    }
}
export interface GetOrganizationRolesResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
    
            id: number;
            organizationId: number;
            roleName: string;
            description: string;
            businessCode: string;
        
    }[];
}
export interface CreateAgentPayload {
 firstName: string;
    middleName: string;
    lastName: string;
    phoneNumber: string;
    gender: string;
    dateOfBirth: string;
    location: string;
    state: string;
    lga: string;
    ward: string;
    bvn: string;
    nin: string;
    roleId: number;
    locationId: number;
}
export interface CreateAgentResponse {
    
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

export interface GetAgentsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        agentId: number;
        userId: string;
        name: string;
        email: string | null;
        phoneNumber: string;
        state: string;
        lga: string;
        ward: string;
        onBoardedOn: string;
        locationCount: number;
        roleCount: number;
        subscribers:number;
        inputDisbursed: number;
        equityPaid: number;
        productSold: number;
      

    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetAgentDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        agentId: number;
        userId: string;
        name: string;
        email: string | null;
        phoneNumber: string;
        state: string;
        lga: string;
        ward: string;
        onBoardedOn: string;
        locations: {
            locationId: number;
            locationName: string;
            locationType: string;
            state: string;
            lga: string;
        }[];
        roles: {
            roleId: number;
            roleName: string;
        }[];
    };
}

export interface GetAgentLocationAssignmentResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
            id: number;
            organizationId: number;
            locationName: string;
            locationTypeId: number;
            locationType: string;
            state: string;
            lga: string;
            stateId: number;
            lgaId: number;
            address: string;
            isActive: boolean;
            capacity: number;
            allocation: number;
            availableCapacity: number;
            capacityType: string | null;
            businessCode: string; 
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetAgentInputAllocationResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       id: number;
       inputName: string;
       allocated: number;
       distributed: number;
       remaining: number;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetAgentPerformanceSummaryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        subscribers: number;
        inputDisbursed: number;
        equityPaid: number;
        productSold: number;
    };
}

export interface GetAgentActivityLogResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       id: number;
        activityType: string;
        activityName: string;
        timeStamp: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}


export interface GetAgentTransactionHistoryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        
            id: number;
            transactionType: string;
            farmerName: string;
            farmerUserId: string;
            inputType: string;
            quantity: number;
            quantityType: string;
            amount: number;
            status: string;
        
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetAgentSubscribersResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        
        id: number;
        farmerName: string;
        farmerUserId: string;
        inputPackage: string;
        inputPackageId: number;
        equityPaid: number;
        status: boolean;
        
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface AssignAgentRolePayload {
    roleId: number;
}

export interface AssignAgentLocationPayload {
    locationId: number;
}   

export interface AgentManagementOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       totalAgents: number;
        totalActiveLocations: number;
        totalInputDisbursed: number;
        totalEquityPaid: number;
        totalProduceSold: number;
    };
}

export interface OrganizationFarmerManagementOverviewData {
    totalFarmers: number;
    activeFarmers: number;
    farmersWithLoans: number;
    recoveryRate: number;
}

export interface GetOrganizationFarmerOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationFarmerManagementOverviewData;
}

export interface CreateLocationPayload {
    locationName: string;
    locationTypeId: number;
    stateId: number;
    lgaId: number;
    address: string;
    capacity: number;
    capacityType: string;
}

export interface CreateLocationResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       id: number;
        organizationId: number;
        locationName: string;
        locationTypeId: number;
        stateId: number;
        lgaId: number;
        address: string;
        isActive: boolean;
        businessCode: string;
    };
}

export interface GetLocationsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
      id: number;
      organizationId: number;
      locationName: string;
      locationTypeId: number;
      locationType: string;
      state: string;
      lga: string;
      stateId: number;
      lgaId: number;
      address: string;
      isActive: boolean;
      capacity: number;
      totalStock: number;
      currentUsage: number;
      assignedAgentCount: string;
      capacityType: string | null;
      businessCode: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetLocationDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       locationType: string;
       state: string;
       lga: string;
       id: number;
       organizationId: number;
       locationName: string;
       locationTypeId: number;
       stateId: number;
       lgaId: number;
       address: string;
       isActive: boolean;
       capacity: number;
       stockLevel: number;
       capacityType: string;
       businessCode: string;
       used: number;
       available: number;
    }

}

export interface GetLocationAgentResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        agentId: number;
        agentName: string;
        agentRole: string;
        totalSubscribers: number;
        totalInputDisbursed: number;
        isActive: boolean;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetLocationInventoryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
       inputId: number;
       inputName: string;
       totalStock: number;
       quantityAllocated: number;
       availableBalance: number;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetLocationActivityResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        activityType: string;
        name: string;
        description: string;
        timeStamp: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface AssignAgentToLocationPayload {
    userId: string;
    roleId: number;
}

export interface GetLocationTypesResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        type: string;
            description: string;
            businessCode: string;
        }[];
}

export interface GetOrganizationFarmersResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
   farmerId: number;
            userId: string;
            name: string;
            phoneNumber: string;
            email: string | null;
            gender: string;
            state: string;
            lga: string;
            ward: string;
            location: string;
            farmerCategory: string;
            level: string;
            agentCount: number;
            membershipCount: number;
            createdOn: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface CreateOrganizationFarmerPayload {
    
    bvn: string;
    nin: string;
    phoneNumber: string;
    email: string | null;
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
    valueChainDto: [
   {
   valueChainType: string;
   items: string[];

      },
     {
      valueChainType: string;
     items: string[];
     },
     {
       valueChainType: string;
       items: string[];
     }
    ]
  }

export interface GetOrganizationFarmerDetailResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        farmerId: number;
        userId: string;
        name: string;
        phoneNumber: string;
        email: string | null;
        gender: string;
        dateOfBirth?: string | null;
        farmerImage?: string | null;
        bvn?: string | null;
        nin?: string | null;
        state: string;
        lga: string;
        ward: string;
        location: string;
        farmerCategory: string;
        level: string;
        createdOn: string;
        valueChainItems: {
            valueChainType: string;
            itemName: string;
        }[];
 
        farmSize: number,
        yearsInAgric: number,
        agents: {
            agentId: number;
            agentName: string;
            agentRole: string;
            assignedOn: string;
            active: boolean;
            /** When present, use for View agent navigation. */
            agentUserId?: string;
        }[],
        memberships: {
            membershipId: number;
            membershipName: string;
            joinedOn: string;
            active: boolean;
            /** When present, display as membership code; else UI falls back to COOP-{membershipId}. */
            membershipCode?: string;

        }[]
    }
}

export interface OrganizationFarmerSalesHistoryItem {
    id: number;
    transactionType?: string;
    inputType?: string;
    quantity?: number;
    quantityType?: string;
    amount?: number;
    status?: string;
    timeStamp?: string;
    transactionDate?: string;
    date?: string;
    /** When present, shown as Product sold; else UI falls back to inputType / transactionType. */
    productSold?: string;
    unitPrice?: number;
    totalValue?: number;
    /** When present, used for payment status column and filter; else UI falls back to status. */
    paymentStatus?: string;
}

export interface GetOrganizationFarmerSalesHistoryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationFarmerSalesHistoryItem[];
}

export interface GetOrganizationFarmerSalesOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        totalVolumeSold: number;
        totalRevenue: number;
        averageSalesValue: number;
    }
}

export interface GetOrganizationFarmerFinancingOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        totalLoansIssued: number;
        totalActiveLoans: number;
        totalRepaid: number;
        totalOutstandingBalance: number;
    }
}

export interface OrganizationFarmerFinancingHistoryRow {
    /** When present, used for input-financing-detail and row actions. */
    id?: number;
    loanName: string;
    amount: number;
    dateIssued: string;
    dueDate: string;
    repaymentPercentage: number;
    status: string;
}

export interface GetOrganizationFarmerFinancingHistoryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationFarmerFinancingHistoryRow[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}



export interface GetOrganizationFarmerFinancingDetailResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        loanName: string;
        loanAmount: number;
        dateIssued: string;
        dueDate: string;
        interestRate: number;
        inputs:[];
        installmentsPaid:[];
        repaymentSchedule:[];
    }

}

export interface GetOrganizationFarmerFinancePaymentHistoryResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        date: string;
        loanAmount: number;
        amountPaid: number;
        methodOfPayment: string;
        balanceRemaining: number;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface GetOrganizationFarmerFinancePaymentOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        totalExpectedRepaymentValue: number;
        totalPaid: number;
        totalOutstanding: number;
        repaymentPercentage: number;
    }
}


export interface GetOrganizationMembershipsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        name: string;
        membershipType: string | null;
        location: string;
        state: string;
        lga: string;
        ward: string;
        contactPerson: string;
        phoneNumber: string;
        userId: string;
        id: number;
        hasbeenAssignedAgent: boolean;
        onBoardedOn: string;
        totalFarmers: number;
        walletBalance: number;
        totalInputReceived: number;
        totalVerifiedFarmers: number;
        totalUnverifiedFarmers: number;
        recoveryAmount: number;
        tier: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface OrganizationAssignAgentToFarmerResponse {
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
dateOfBirth: string | null;
onboardedByUserId: string | null;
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

export interface OrganizationFarmerFarmsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        farmState: string;
        farmLga: string;
        farmWard: string;
        farmName: string;
        farmLocation: string;
        farmId: number;
        landSize: number;
        documentStatus: string;
        mappingStatus: string;
        dateAdded: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface CreateOrganizationMembershipPayload {
        isLeaderAFarmer: boolean;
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

export interface GetOrganizationMembershipOverviewResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        totalMemberships: number;
        totalFarmers: number;
        totalVerifiedFarmers: number;
        totalUnverifiedFarmers: number;
        totalRecoveryAmount: number;
        totalInputDisbursed: number;
    }
}

export interface OrganizationMembershipDetailResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        membership: {
            userId: string;
            membershipId: number;
            name: string;
            membershipType: string;
            status: string;
            dateCreated: string;
            location: string;
            leaderName: string;
        },
        summary: {
            totalFarmers: number;
            totalAgents: number;
            totalFarmSize: number;
            totalFarms: number;
            farmsMapped: number;
            mappingProgressPercentage: number;
            totalVerifiedFarmers: number;
            totalUnverifiedFarmers: number;
        },
        mappingProgress: {
            totalFarms: number;
            completed: number;
            inProgress: number;
            notStarted: number;
        },
        farmerLinkHistogram: [
            {
                year: number;
                month: number;
                farmerCount: number;
            }
        ],
        farmerInputDisbursedLinkHistogram: [],
        recentActivities: [],
        canAddFarmer: boolean;
    }
}

export interface OrganizationMembershipFarmersResponse {
    
        code: string;
        succeeded: boolean;
        message: string | null;
        data: {
            state: string;
            lga: string;
            mappingStatus: string;
            id: number;
            farmerUserId: string;
            fullName: string;
            level: string;
            dateAdded: string;
            totalFarms: number;
            landSize: number;
            cooperativeId: number;
            cooperativeName: string | null;
            dateJoined: string;
            onboardedBy: string | null;
            isLeaderAFarmer: boolean;
            memberShipTypeId: number;
            name: string | null;
            membershipType: string | null;
            location: string | null;
            ward: string | null;   
            contactPerson: string | null;
            email: string | null;
            phoneNumber: string | null;
            userId: string | null;
            tier: string | null;
        }[];
        count: number;
        pageSize: number;
        pageNumber: number;
        totalPages: number;
    
}