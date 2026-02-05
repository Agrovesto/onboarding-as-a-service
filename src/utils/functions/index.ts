import { UserType } from './Enums';
import { organizeAgentLinks, organizeFarmerLinks, SidebarSection } from '@/components/Sidebar/SidebarData';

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
    default:
      return "Dashboard";
  }

  // Flatten all links from all sections
  const allLinks = sections.flatMap((section) => section.links);

  // Find the link that matches the current pathname
  const currentLink = allLinks.find((link) => link.path === pathname);

  // Return the label of the current link, or "Dashboard" as fallback
  return currentLink?.label || "Dashboard";
};
