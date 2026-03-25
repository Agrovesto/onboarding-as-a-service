import {UserType} from './Enums';

import { organizeAgentLinks, organizeFarmerLinks, organizeMembershipLinks, organizeOrganizationLinks, SidebarSection } from '@/components/Sidebar/SidebarData';

/**
 * Gets the sidebar title based on the user's role and current pathname
 * @param superRole - The user's super role (UserType)
 * @param pathname - The current pathname from the location
 * @returns The label of the current link, or "Dashboard" as fallback
 */
export const getSidebarTitle = (superRole: UserType | null | undefined, pathname: string): string => {
  // Get sidebar sections based on user role
  let sections: SidebarSection[];
  
  switch (superRole) {
    case UserType.AGENT:
    case UserType.FIELD:
    case UserType.WAREHOUSE:
    case UserType.OPERATION:
      sections = organizeAgentLinks();
      break;
    case UserType.FARMER:
      sections = organizeFarmerLinks();
      break;
    case UserType.MEMBERSHIP:
      sections = organizeMembershipLinks();
      break;
    case UserType.ORGANIZATION:
      sections = organizeOrganizationLinks();
      break;
    default:
      return "Dashboard";
  }

  // Flatten all links from all sections
  const allLinks = sections.flatMap((section) => section.links);

  // Find exact path match first
  const exactMatch = allLinks.find((link) => link.path === pathname);
  if (exactMatch) return exactMatch.label;

  // For nested routes, use longest matching path (e.g. /membership/farmers/view-farmer/1 -> "Farmers")
  const sortedByPathLength = [...allLinks].filter((link) => pathname.startsWith(link.path)).sort((a, b) => b.path.length - a.path.length);
  return sortedByPathLength[0]?.label ?? "Dashboard";
};

// Helper functions to get time based greeting
export const getTimeBasedGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
};
