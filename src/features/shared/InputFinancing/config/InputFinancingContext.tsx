import React, { createContext, useContext, useMemo } from 'react';

import {
  buildListPath,
  buildSubscriberDetailPath,
  INPUT_FINANCING_BASE_PATH,
  type InputFinancingPov,
} from './inputFinancingPov';

import type { SubscriberType } from '@/utils/functions/Enums';

export interface InputFinancingContextValue {
  /** Current point of view (organization or agent). */
  pov: InputFinancingPov;
  /** Base path for input financing routes. */
  basePath: string;
  /** Whether the current POV is agent. */
  isAgent: boolean;
  /** Whether the current POV is organization. */
  isOrganization: boolean;
  /** Whether the current POV is membership. */
  isMembership: boolean;
  /** Whether the current POV is farmer. */
  isFarmer: boolean;

  /**
   * Builds a subscriber detail path for the active POV.
   *
   * @param subscriptionId - Subscription identifier.
   * @param viewType - Subscriber status view type.
   * @returns Full route path.
   */
  getSubscriberDetailPath: (subscriptionId: number, viewType: SubscriberType) => string;
  /** Returns the list page path for the active POV. */
  getListPath: () => string;
}

const InputFinancingContext = createContext<InputFinancingContextValue | null>(null);

export interface InputFinancingProviderProps {
  pov: InputFinancingPov;
  children: React.ReactNode;
}

/**
 * Provides POV-scoped routing helpers for shared Input Financing components.
 *
 * @param props - Provider props including POV and children.
 * @returns Context provider wrapping children.
 */
export const InputFinancingProvider: React.FC<InputFinancingProviderProps> = ({
  pov,
  children,
}) => {
  const value = useMemo((): InputFinancingContextValue => {
    const basePath = INPUT_FINANCING_BASE_PATH[pov];
    return {
      pov,
      basePath,
      isAgent: pov === 'agent',
      isOrganization: pov === 'organization',
      isMembership: pov === 'membership',
      isFarmer: pov === 'farmer',
      getSubscriberDetailPath: (subscriptionId: number, viewType: SubscriberType) =>
        buildSubscriberDetailPath(pov, subscriptionId, viewType),
      getListPath: () => buildListPath(pov),
    };
  }, [pov]);

  return (
    <InputFinancingContext.Provider value={value}>{children}</InputFinancingContext.Provider>
  );
};

/**
 * Reads the active Input Financing POV context.
 *
 * @returns POV context value.
 * @throws When used outside `InputFinancingProvider`.
 */
export const useInputFinancingContext = (): InputFinancingContextValue => {
  const context = useContext(InputFinancingContext);
  if (context == null) {
    throw new Error('useInputFinancingContext must be used within InputFinancingProvider');
  }
  return context;
};

/**
 * Reads POV context when available; falls back to organization POV.
 *
 * @returns POV context value with organization defaults when no provider is present.
 */
export const useInputFinancingContextOptional = (): InputFinancingContextValue => {
  const context = useContext(InputFinancingContext);
  if (context != null) return context;

  const pov: InputFinancingPov = 'organization';
  const basePath = INPUT_FINANCING_BASE_PATH[pov];
  return {
    pov,
    basePath,
    isAgent: false,
    isOrganization: true,
    isMembership: false,
    isFarmer: false,
    getSubscriberDetailPath: (subscriptionId: number, viewType: SubscriberType) =>
      buildSubscriberDetailPath(pov, subscriptionId, viewType),
    getListPath: () => buildListPath(pov),
  };
};
