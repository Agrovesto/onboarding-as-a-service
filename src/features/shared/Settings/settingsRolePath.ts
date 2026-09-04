import { UserType } from '@/utils/functions/Enums';

/**
 * Maps a dashboard role to its URL path segment for settings navigation.
 *
 * @param role - Effective user role
 * @returns Path segment (e.g. "agent") or null when settings are not supported
 */
export const getSettingsRolePathSegment = (role: UserType | string | null): string | null => {
  switch (role) {
    case UserType.AGENT:
    case 'Agent':
      return 'agent';
    case UserType.FARMER:
    case 'Farmer':
      return 'farmer';
    case UserType.MEMBERSHIP:
    case 'MemberShip':
    case 'Membership':
      return 'membership';
    default:
      return null;
  }
};

/**
 * Whether the given role should see the forced credential-change prompt.
 *
 * @param role - Effective user role
 * @returns True for farmer, agent, and membership dashboards
 */
export const isCredentialChangePromptRole = (role: UserType | string | null): boolean =>
  getSettingsRolePathSegment(role) != null;
