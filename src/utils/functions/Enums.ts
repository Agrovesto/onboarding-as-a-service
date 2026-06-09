export enum UserType {
  BUSINESS = "Business",
  ORGANIZATION = "Organization",
  AGENT = "Agent",
  COOPERATIVE = "Cooperative",
  MEMBERSHIP = "MemberShip",
  FARMER = "Farmer",
  WAREHOUSE = "Warehouse",
  OPERATION = "Operations",
  FIELD = "Field",
  FINANCE = "Finance",
  SALES = "Sales",
  ADMIN = "Admin",
  SUPERVISOR = "Supervisor"
}

  export const rolePriority: Record<UserType, number> = {
    [UserType.ADMIN]: 110,
    [UserType.BUSINESS]: 100,
    [UserType.ORGANIZATION]: 90,
    [UserType.AGENT]: 80,
    [UserType.COOPERATIVE]: 70,
    [UserType.MEMBERSHIP]: 65,
    [UserType.FARMER]: 60,
    [UserType.WAREHOUSE]: 50,
    [UserType.OPERATION]: 40,
    [UserType.SUPERVISOR]: 30,
    [UserType.FIELD]: 20,
    [UserType.SALES]: 10,
    [UserType.FINANCE]: 5
  };

  
  export const getSuperRole = (roles: string[]): UserType => {
    return roles
      .map(role => role as UserType)
      .sort((a, b) => rolePriority[b] - rolePriority[a])[0];
  };


  export const userTypeRoutes: Record<UserType, string> = {
    [UserType.BUSINESS]: '/',
    [UserType.ORGANIZATION]: '/organization/agents',
    [UserType.AGENT]: '/agent',
    [UserType.COOPERATIVE]: '/',
    [UserType.MEMBERSHIP]: '/membership',
    [UserType.FARMER]: '/farmer',
    [UserType.ADMIN]: '/',
    [UserType.WAREHOUSE]: '/',
    [UserType.OPERATION]: '/',
    [UserType.SUPERVISOR]: '/',
    [UserType.FIELD]: '/',
    [UserType.SALES]: '/',
    [UserType.FINANCE]: '/',
  };
  

  export enum SubscriberType {
    ALL = 0,
    PENDING_APPROVAL = 1,
    PENDING_COMMITMENT = 2,
    PENDING_DISBURSEMENT = 3,
    ACTIVE = 4,
    COMPLETED = 5,
    DEFAULTED = 6
  }

  export enum ExportFormat {
    EXCEL = 1,
    PDF = 2
  }