/**
 * Auth/onboarding helpers for Demo vs Live vs Preview business bootstrap.
 *
 * Demo/Live: use env-prefilled business code (no loadBusiness).
 * Preview: resolve signage and call loadBusiness for branding.
 */

export type AppDeployMode = 'Demo' | 'Live' | 'Preview';

/**
 * Normalizes `VITE_DEMO` into a known deploy mode.
 *
 * @returns Demo | Live | Preview (defaults to Demo for unknown values)
 */
export function getAppDeployMode(): AppDeployMode {
  const raw = String(import.meta.env.VITE_DEMO ?? 'Demo').trim();
  if (raw === 'Live') return 'Live';
  if (raw === 'Preview') return 'Preview';
  return 'Demo';
}

/**
 * @returns True when the app should fetch business branding via loadBusiness.
 */
export function isPreviewMode(): boolean {
  return getAppDeployMode() === 'Preview';
}

/**
 * Resolves the env business code used for Demo/Live and as Preview fallback.
 *
 * @returns `VITE_BUSINESS_CODE`, else `VITE_BSCD`, else empty string
 */
export function getEnvBusinessCode(): string {
  const primary = String(import.meta.env.VITE_BUSINESS_CODE ?? '').trim();
  if (primary) return primary;
  return String(import.meta.env.VITE_BSCD ?? '').trim();
}

/**
 * Resolves business signage for Preview loadBusiness calls.
 *
 * @param searchParams - Optional URL search params (query `signage` wins)
 * @returns Signage string, or empty when unset
 */
export function resolveSignage(searchParams?: URLSearchParams | null): string {
  const fromQuery = searchParams?.get('signage')?.trim() ?? '';
  if (fromQuery) return fromQuery;
  return String(import.meta.env.VITE_BUSINESS_SIGNAGE ?? '').trim();
}

/**
 * Resolves the business code from query `bsCd` or env for auth pages.
 *
 * @param searchParams - Optional URL search params
 * @returns Business code string
 */
export function resolveBusinessCode(searchParams?: URLSearchParams | null): string {
  const fromQuery = searchParams?.get('bsCd')?.trim() ?? '';
  if (fromQuery) return fromQuery;
  return getEnvBusinessCode();
}
