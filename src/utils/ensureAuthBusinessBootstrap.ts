import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';

import authApis from '@/services/auth/authApis';
import type { LoadBusinessResponsePayload } from '@/services/auth/types';
import {
  setBusinessCode,
  setBusinessLogo,
  setBusinessName,
  setBusinessWebsite,
  setSignage,
} from '@/states/slices/businessReducer';
import {
  getEnvBusinessCode,
  isPreviewMode,
  resolveBusinessCode,
  resolveSignage,
} from '@/utils/businessEnv';

export interface EnsureAuthBusinessResult {
  /** Raw loadBusiness response when Preview fetch succeeded; otherwise null */
  businessData: LoadBusinessResponsePayload | null;
}

/**
 * Bootstraps business code (and Preview branding) for auth/onboarding screens.
 *
 * - Demo/Live: dispatches env business code only; does not call loadBusiness.
 * - Preview: requires signage; calls loadBusiness and dispatches branding fields.
 *
 * @param dispatch - Redux dispatch
 * @param searchParams - Optional URL search params for `bsCd` / `signage`
 * @returns Business payload when loaded in Preview; otherwise null data
 */
export async function ensureAuthBusinessBootstrap(
  dispatch: Dispatch<UnknownAction>,
  searchParams?: URLSearchParams | null,
): Promise<EnsureAuthBusinessResult> {
  const businessCode = resolveBusinessCode(searchParams);

  if (!isPreviewMode()) {
    if (businessCode) {
      dispatch(setBusinessCode(businessCode));
    }
    return { businessData: null };
  }

  const signage = resolveSignage(searchParams);
  if (businessCode) {
    dispatch(setBusinessCode(businessCode));
  }
  if (!businessCode || !signage) {
    console.warn(
      '[ensureAuthBusinessBootstrap] Preview mode requires businessCode and signage; skipping loadBusiness',
    );
    return { businessData: null };
  }

  dispatch(setSignage(signage));

  try {
    const response = await authApis.loadBusiness({
      businessCode,
      signage,
    });
    const { data } = response;
    dispatch(setBusinessName(data.businessName));
    dispatch(setBusinessCode(data.businessCode));
    dispatch(setBusinessLogo(data.businessLogo));
    dispatch(setBusinessWebsite(data.website));
    return { businessData: response };
  } catch {
    toast.error('Failed to fetch business data');
    // Keep env/query business code so auth APIs can still run.
    if (businessCode) {
      dispatch(setBusinessCode(businessCode));
    }
    return { businessData: null };
  }
}

/**
 * Ensures Redux has a business code from env when Demo/Live (or Preview without load).
 * Safe to call from onboarding useEffects; Preview may already be hydrated by SignUp.
 *
 * @param dispatch - Redux dispatch
 */
export function ensureEnvBusinessCode(dispatch: Dispatch<UnknownAction>): void {
  const code = getEnvBusinessCode();
  if (code) {
    dispatch(setBusinessCode(code));
  }
}
