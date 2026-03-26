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
            }
        }[];
        roles: {
            roleId: number;
            roleName: string;
        }[];
    };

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
        totalEquityPaid: number;
        totalProduceSold: number;
    };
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
        }[],
        memberships: {
            membershipId: number;
            membershipName: string;
        }[]
    }
}
