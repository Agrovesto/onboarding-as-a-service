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

  
  // get the super role from the roles array and return the highest priority role
  export const getSuperRole = (roles: string[]): UserType => {
    return roles
      .map(role => role as UserType)
      .sort((a, b) => rolePriority[b] - rolePriority[a])[0];
  };

  /** Roles that have a real dashboard and route set in the app. */
  export const DASHBOARD_ROLES: UserType[] = [
    UserType.ORGANIZATION,
    UserType.AGENT,
    UserType.MEMBERSHIP,
    UserType.FARMER,
  ];

  /** Human-readable labels for role switcher UI. */
  export const roleDisplayLabel: Record<UserType, string> = {
    [UserType.BUSINESS]: 'Business',
    [UserType.ORGANIZATION]: 'Organization',
    [UserType.AGENT]: 'Agent',
    [UserType.COOPERATIVE]: 'Cooperative',
    [UserType.MEMBERSHIP]: 'Membership',
    [UserType.FARMER]: 'Farmer',
    [UserType.WAREHOUSE]: 'Warehouse',
    [UserType.OPERATION]: 'Operations',
    [UserType.FIELD]: 'Field',
    [UserType.FINANCE]: 'Finance',
    [UserType.SALES]: 'Sales',
    [UserType.ADMIN]: 'Admin',
    [UserType.SUPERVISOR]: 'Supervisor',
  };

  /**
   * Returns the role currently used to drive sidebar, routes, and header.
   * Uses activeRole when valid; otherwise falls back to the super role.
   */
  export const getEffectiveRole = (
    roles: string[],
    activeRole: string | null,
  ): UserType => {
    if (activeRole != null && roles.includes(activeRole)) {
      return activeRole as UserType;
    }
    return getSuperRole(roles);
  };

  /**
   * Dashboard roles the user can switch to, excluding the current effective role.
   */
  export const getSwitchableRoles = (
    roles: string[],
    activeRole: string | null,
  ): UserType[] => {
    const effectiveRole = getEffectiveRole(roles, activeRole);
    const uniqueDashboardRoles = [...new Set(roles.map((role) => role as UserType))].filter(
      (role) => DASHBOARD_ROLES.includes(role),
    );
    return uniqueDashboardRoles.filter((role) => role !== effectiveRole);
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

  /**
   * POV path prefixes mapped to dashboard roles.
   * Longer/more specific prefixes are listed first so `/membership/agents`
   * resolves to Membership, not Agent.
   */
  const DASHBOARD_PATH_PREFIXES: ReadonlyArray<{ prefix: string; role: UserType }> = [
    { prefix: '/organization', role: UserType.ORGANIZATION },
    { prefix: '/membership', role: UserType.MEMBERSHIP },
    { prefix: '/agent', role: UserType.AGENT },
    { prefix: '/farmer', role: UserType.FARMER },
  ];

  /**
   * Returns the dashboard {@link UserType} required for a pathname, or null
   * when the path is not under a known POV prefix.
   *
   * @param pathname - Current location pathname (e.g. `/farmer/farms`)
   * @returns Matching dashboard role, or null
   */
  export function getDashboardRoleForPath(pathname: string): UserType | null {
    for (const { prefix, role } of DASHBOARD_PATH_PREFIXES) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        return role;
      }
    }
    return null;
  }
  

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
    DAILY = 1,
    WEEKLY = 2,
    MONTHLY = 3,
    QUARTERLY = 4,
    YEARLY = 5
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

  /** Backend ApprovalState for approve/reject flows (subscriber review, input release). */
  export enum ApprovalState {
    Approved = 1,
    Rejected = 2,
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