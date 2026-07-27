import { useEffect, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import {
  logout,
  selectActiveRole,
  selectRoles,
  selectToken,
  setActiveRole,
} from '@/states/slices/authReducer';
import { getDashboardRoleForPath } from '@/utils/functions/Enums';

interface RoleRouteGuardProps {
  children: ReactNode;
}

/**
 * Enforces that authenticated users only visit POV routes for roles they belong to.
 * Foreign POV paths trigger logout; owned roles with a mismatched activeRole are synced.
 * Skips enforcement when there is no token (intentional logout / unauthenticated).
 *
 * @param props.children - Protected app content (typically MainRoutes)
 */
const RoleRouteGuard = ({ children }: RoleRouteGuardProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const token = useAppSelector(selectToken);
  const roles = useAppSelector(selectRoles);
  const activeRole = useAppSelector(selectActiveRole);

  useEffect(() => {
    // After logout, roles clear while still on a POV path — do not toast as unauthorized.
    if (!token) {
      return;
    }

    const requiredRole = getDashboardRoleForPath(pathname);
    if (requiredRole == null) {
      return;
    }

    const ownsRole = roles.includes(requiredRole);
    if (!ownsRole) {
      toast.error('You do not have access to this area. Please sign in again.');
      dispatch(logout());
      void navigate('/login', { replace: true });
      return;
    }

    if (activeRole !== requiredRole) {
      dispatch(setActiveRole(requiredRole));
    }
  }, [pathname, roles, activeRole, token, dispatch, navigate]);

  return children;
};

export default RoleRouteGuard;
