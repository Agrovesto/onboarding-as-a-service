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

  export enum RiskCategory {
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3
  }

  export enum InputSubScriptionType {
    INDIVIDUAL = 1,
    MEMBERSHIP = 2,
    BOTH = 3
  }
  export enum RepaymentFrequency {
    WEEKLY = 1,
    BI_WEEKLY = 2,
    MONTHLY = 3,
    QUARTERLY = 4,
    ANNUALLY = 5
  }
  export enum InputStructureType {
    PHYSICAL = 1,
    MONETARY = 2
  }

  export enum CommitmentType {
    STATIC_FEE = 1,
    PERCENTAGE_OF_TOTAL_VALUE = 2,
    CUSTOM = 3
  }


  export enum InputPackageRepaymentMode {
    CASH = 1,
    PRODUCE = 2,
    HYBRID = 3,
    REVENUE_SHARE = 4
  }

  export enum AdditionalCostType {
    LOGISTICS = 1,
    LABOR = 2,
    INSURANCE = 3,
    SERVICE = 4,
    OTHER = 5
  }


    //"commitmentValue": 10,
  // If CommitmentType = PercentageOfTotalValue:
  //   0.1 = 10%
  // If StaticFee:
  //   actual amount (e.g. 50000)



    /*
    Physical:
      - Must match SUM(quantity * unitCost)
      - If 0 → backend calculates automatically
    Monetary:
      - Must be provided explicitly
  */