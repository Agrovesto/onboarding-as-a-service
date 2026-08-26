import { useMemo } from 'react';

import { useAppSelector } from '@/hooks';
import type {
  GetSubscribersForInputFinancingScopedParams,
  InputFinancingScopedParams,
} from '@/services/organization/input-financing/inputfinancing.service';
import {
  selectActiveOrganizationCode,
  selectCurrentLoggedInUserRole,
} from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

/**
 * Builds scoped query params for organization-scoped input-financing APIs,
 * including `currentLoggedInUserRole` for multi-role users (Agrovesto-003).
 *
 * @returns Scoped params when business and organization are available; otherwise null.
 */
export const useInputFinancingScopedParams = (): InputFinancingScopedParams | null => {
  const businessCode = useAppSelector(selectBusinessCode);
  const organizationCode = useAppSelector(selectActiveOrganizationCode);
  const currentLoggedInUserRole = useAppSelector(selectCurrentLoggedInUserRole);

  return useMemo((): InputFinancingScopedParams | null => {
    if (!businessCode || !organizationCode) {
      return null;
    }

    return { businessCode, organizationCode, currentLoggedInUserRole };
  }, [businessCode, organizationCode, currentLoggedInUserRole]);
};

/**
 * Builds scoped params for input-financing APIs that require the effective role.
 * Same shape as {@link useInputFinancingScopedParams}.
 *
 * @returns Params when business and organization are available; otherwise null.
 */
export const useGetSubscribersScopedParams =
  (): GetSubscribersForInputFinancingScopedParams | null => {
    return useInputFinancingScopedParams();
  };
