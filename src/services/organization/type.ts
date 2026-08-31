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
    email?: string;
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

/** Payload for POST /api/v2/organization/edit-agent (identity + contact; no role/location). */
export interface EditAgentPayload {
  firstName: string;
  middleName: string;
  lastName: string;
  phoneNumber: string;
  gender: string;
  /** DD-MM-YYYY per API contract. */
  dateOfBirth: string;
  location: string;
  state: string;
  lga: string;
  ward: string;
  bvn: string;
  nin: string;
  email?: string;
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
    agentUserId: string;
    isPrimary: boolean;
}

/** Body for `changeAgentLocation` (agent-centric location reassignment). */
export interface ChangeAgentLocationPayload {
    locationId: number;
    isPrimary: boolean;
}

/** Body for `reassignPrimaryAgent` (warehouse location primary swap). */
export interface ReassignPrimaryAgentPayload {
    newPrimaryAgentUserId: string;
}

/** Body for `removeAgentFromLocation`. */
export interface RemoveAgentFromLocationPayload {
    userId: string;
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
    locationName: string,
    locationStatus: string,
    locationTypeId: number,
    latitude: number,
    longitude: number,
    capacity: number,
    capacityType: string,
    stateId: number,
    lgaId: number,
    wardId: number,
    address: string,
    ownerShipType: string,
    dateOfCommissioning: string,
    hasTemperatureControl: boolean,
    temperatureControlTypeId: number,
    moduleIds: number[],
    storageCategoryIds: number[],
    /** Set when creating a sub-location via create-sublocation; omit for top-level locations. */
    parentLocationId?: number | null,
}

/**
 * Normalized row from location-form LOV endpoints (modules, storage categories, temperature types).
 * Raw API rows may use `name`, `type`, or `description` for the display label.
 */
export interface LocationFormLovRow {
    id: number;
    name?: string;
    type?: string;
    description?: string;
}

export interface GetLocationFormLovListResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: LocationFormLovRow[];
}

export interface CreateLocationResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        location: {
            id: number,
            organizationId: number,
            businessCode: string,
            locationName: string,
            capacity: number,
            capacityType: string,
            stockLevel: number,
            locationTypeId: number,
            locationTypeName: string | null,
            stateId: number,
            stateName: string | null,
            lgaId: number,
            lgaName: string | null,
            address: string,
            isActive: boolean,
            parentLocationId: number | null,
            createdOn: string,
            createdByUserId: string | null,
            used: number,
            available: number,
        },
        agentAssigned: boolean,
        agentWarning: string,
    };
}

export interface LocationListAgentRow {
    agentId: number;
    userId: string;
    name: string;
    isPrimary: boolean;
}

/** Row from `GET /api/v2/organization/locations`. */
export interface LocationListItem {
    id: number;
    locationName: string;
    address: string | null;
    locationTypeId: number;
    locationTypeName: string | null;
    capacity: number;
    capacityType: string | null;
    stockLevel: number;
    agents: LocationListAgentRow[] | null;
    primaryAgent: LocationListAgentRow | null;
    locationStatus: string | null;
    isActive: boolean | null;
  
    
}

export interface GetLocationsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: LocationListItem[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

/**
 * Response for `GET /api/v2/organization/locations-by-agent`.
 * Locations are nested under `data.data` (double envelope).
 */
export interface GetLocationsByAgentResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: GetLocationsResponse;
}

export interface GetLocationDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number,
        locationName: string,
        locationTypeId: number,
        locationTypeName: string,
        capacity: number,
        capacityType: string | null,
        stockLevel: number,
        address: string | null,
        hasTemperatureControl: boolean,
        temperatureControlType: string | null,
        dateOfCommissioning: string,
        modules: string[],
        storageCategories: string[],
        agents: {
                agentId: number,
                userId: string,
                name: string,
                isPrimary: boolean,
            }[],
    primaryAgent: {
        agentId: number,
        userId: string,
        name: string,
        isPrimary: boolean,
    } | null,
    locationStatus: string | null,
    latitude: number,
    longitude: number,
    ownerShip: string | null,
    stateId?: number,
    lgaId?: number,
    wardId?: number,
    ward?: string,
    temperatureControlTypeId?: number,
    parentLocationId: number | null,
    children: {
        id: number,
        locationName: string,
        locationTypeId: number,
        locationTypeName: string,
        capacity: number,
        capacityType: string,
        stockLevel: number,
    }[],
    };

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
        id: number;
        productCode: string;
        batchNumber: string;
        inventoryOwner: string | null;
        quantity: number;
        quantityType: string;
        storageDate: string;
        expiryDate: string;
        qualityGrade: string;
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
        dob?: string | null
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

export interface GetLocationDashboardResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        totalWarehouses: number;
        totalSubWarehouses: number,
        totalInventory: number,
        totalCapacity: number,
        totalStockLevel: number,
        occupancyRate: number,
        availableCapacity: number,
        activeAgents: number,
        inactiveAgents: number,
        totalIncomingInventory: number,
        totalOutgoingInventory: number,
        totalInventoryRecords: number,
        totalInventoryQuantity: number
    }
}

export interface AddLocationInventoryPayload {
        productId: number,
        batchNumber: string,
        inventoryOwner: string,
        quantity: number,
        quantityType: string,
        description: string,
        storageDate: string,
        expiryDate: string,
        qualityGrade: string

}

/**
 * Shared payload shape for destructive endpoints that require a justification.
 * Used by `DELETE /delete-inventory`, `DELETE /delete-sublocation`, etc.
 */
export interface DeleteWithReasonPayload {
        forceDelete: boolean;
        reason: string;
}

/** Payload for `DELETE /api/v2/organization/delete-inventory`. */
export type DeleteLocationInventoryPayload = DeleteWithReasonPayload;

/** Payload for `DELETE /api/v2/organization/delete-sublocation`. */
export type DeleteSubWarehousePayload = DeleteWithReasonPayload;

export interface GetSubWarehousesResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
     [key: string]: unknown;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}




/** Row from `GET /api/lov/organization-product-categories`. */
export interface OrganizationProductCategoryLovRow {
    id: number;
    categoryName: string;
    businessCode: string;
}

export interface GetOrganizationProductCategoriesResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationProductCategoryLovRow[];
}

export interface GetProductsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        organizationId: number;
        productCategoryId: number;
        productName: string;
        productCode: string;
        season: string;
        unitType: string;
        businessCode: string;
        isActive: boolean;
        createdOn: string;
        productCategory: string;
        minimumOrderQuantity: number;
        maximumOrderQuantity: number;
        description: string;
    }[];
    count: number;
    pageSize: number;
    pageNumber: number;
    totalPages: number;
}

export interface CreateProductPayload {
    
        productCategoryId: number,
        productName: string,
        productCode: string,
        season: string,
        unitType: string,
        description: string,
        maximumOrderQuantity: number,
        minimumOrderQuantity: number
    
}

export interface GetProductDetailsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        id: number;
        organizationId: number;
        productCategoryId: number;
        productName: string;
        productCode: string;
        season: string;
        unitType: string;
        businessCode: string;
        isActive: boolean;
        createdOn: string;
        productCategory: string;
        minimumOrderQuantity: number;
        maximumOrderQuantity: number;
        description: string;
    }
}

/** Agent row from `GET /location-agents` (primary or supporting). */
export interface LocationAgentAssignmentRow {
    agentId: number;
    name: string;
    assignedOn: string;
    status: string;
    /** When returned by API, used for agent profile navigation. */
    userId?: string;
}

export interface GetLocationAgentsResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: {
        primaryAgent: LocationAgentAssignmentRow | null;
        otherAgents: LocationAgentAssignmentRow[];
    };
}

/** Row-level validation error from organization membership bulk upload. */
export interface OrganizationMembershipBulkUploadRowError {
    rowNumber: number;
    membershipName: string | null;
    phoneNumber: string | null;
    messages: string[];
}

/** Summary payload returned by POST /api/v2/organization/upload-bulk-membership. */
export interface OrganizationMembershipBulkUploadData {
    totalRows: number;
    successCount: number;
    failureCount: number;
    errors: OrganizationMembershipBulkUploadRowError[];
}

export interface OrganizationMembershipBulkUploadResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationMembershipBulkUploadData;
}

/** Row-level validation error from organization farmer bulk onboard. */
export interface OrganizationFarmerBulkUploadRowError {
    rowIndex: number;
    phoneNumber: string;
    reason: string;
}

/** Summary payload returned by POST /api/v2/organization/bulk-onboard (farmers). */
export interface OrganizationFarmerBulkUploadData {
    totalRows: number;
    successCount: number;
    failureCount: number;
    /** Rows skipped because the farmer already existed (agent/membership bulk). */
    alreadyExistedCount?: number;
    errors: OrganizationFarmerBulkUploadRowError[];
}

export interface OrganizationFarmerBulkUploadResponse {
    code: string;
    succeeded: boolean;
    message: string;
    data: OrganizationFarmerBulkUploadData;
}