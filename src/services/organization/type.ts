export interface OrganizationProfilePayload {
    companyType: string; // Business(1),LLC(2), PLC(3), NGO(4)
    roleInOrganization: string; // Admin, Director, COO, CEO, CTO
    contactEmail: string; // same as email used for create-account
    companyEmail: string;
      
    companyName: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    organizationPhone?: string;
    stateId: number;
    lgaId: number;
    companyAddress: string;
    cacNumber?: string;
}