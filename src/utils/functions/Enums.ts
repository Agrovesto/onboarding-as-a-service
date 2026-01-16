export enum UserType {
  BUSINESS = "Business",
  ORGANIZATION = "Organization",
  AGENT = "Agent",
  COOPERATIVE = "Cooperative",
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
    [UserType.BUSINESS]: "/business",
    [UserType.ORGANIZATION]: "/business",
    [UserType.AGENT]: "/agent",
    [UserType.COOPERATIVE]: "/cooperative",
    [UserType.FARMER]: "/farmer",
    [UserType.ADMIN]: "/business",
    [UserType.WAREHOUSE]: "/warehouse",
    [UserType.OPERATION]: "/operation",
    [UserType.SUPERVISOR]: "/operation",
    [UserType.FIELD]: "/field",
    [UserType.SALES]: "/sales",
    [UserType.FINANCE]: "/finance"
  };
  