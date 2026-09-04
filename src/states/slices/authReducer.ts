
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

import { RootState } from "../store";

import { UserPayload } from '@/services/auth/types';
import { getEffectiveRole } from '@/utils/functions/Enums';

export interface OrganizationDto{
  organizationCode: string;
  organizationName: string;
}
export interface AuthenticationState {
  user: UserPayload | null;
  token: string | null;
  refreshToken?: string;
  roles: string[] | null;
  activeRole: string | null;
  globalLoading: boolean;
  organizations: OrganizationDto[];
  /** Currently selected organization for API scoping; null until picked or auto-selected. */
  activeOrganization: OrganizationDto | null;
}

const initialState: AuthenticationState = {
  user: null,
  token: null,
  refreshToken: "",
  globalLoading: false,
  roles: null,
  activeRole: null,
  organizations: [],
  activeOrganization: null,
};

export const AuthSlice = createSlice({
  initialState,
  name: "auths",
  reducers: {
    setUser: (state, action: PayloadAction<UserPayload>) => {
      state.user = action.payload;
    },
    /**
     * Merges a partial update into the persisted user (e.g. clear requiresCredentialChange).
     *
     * @param action - Fields to overwrite on the current user
     */
    patchUser: (state, action: PayloadAction<Partial<UserPayload>>) => {
      if (state.user == null) return;
      state.user = { ...state.user, ...action.payload };
    },
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
    },
    setRefreshToken: (state, action: PayloadAction<string | undefined>) => {
      state.refreshToken = action.payload;
    },
    setRoles: (state, action: PayloadAction<string[]>) => {
      state.roles = action.payload;
    },
    setActiveRole: (state, action: PayloadAction<string>) => {
      state.activeRole = action.payload;
    },
    setOrganizations: (state, action: PayloadAction<OrganizationDto[]>) => {
      state.organizations = action.payload;
    },
    setActiveOrganization: (state, action: PayloadAction<OrganizationDto | null>) => {
      state.activeOrganization = action.payload;
    },
    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      state.globalLoading = action.payload;
    },
    reset: (state) => {
      Object.assign(state, initialState);
    },
    logout: (state) => {
      Object.assign(state, initialState);
    },
  },
});

export const {
  setUser,
  patchUser,
  setToken,
  reset,
  setRefreshToken,
  setGlobalLoading,
  logout,
  setRoles,
  setActiveRole,
  setOrganizations,
  setActiveOrganization,
} = AuthSlice.actions;

export const selectUser = (state: RootState) => state.auths.user;
export const selectToken = (state: RootState) => state.auths.token;
export const globalLoading = (state: RootState) => state.auths.globalLoading;
export const selectRefreshToken = (state: RootState) =>
  state.auths.refreshToken;

const EMPTY_ROLES: string[] = [];

export const selectRoles = (state: RootState): string[] =>
  state.auths.roles ?? EMPTY_ROLES;
export const selectActiveRole = (state: RootState) => state.auths.activeRole;
export const isAuthenticated = (state: RootState) =>
  !!state.auths.token && !!state.auths.user;
export const selectOrganizations = (state: RootState) =>
  state.auths.organizations;
export const selectActiveOrganization = (state: RootState) =>
  state.auths.activeOrganization;
/**
 * Returns the active organization's code, or an empty string when none is selected.
 *
 * @param state - Redux root state
 * @returns Organization code used for API query params
 */
export const selectActiveOrganizationCode = (state: RootState): string =>
  state.auths.activeOrganization?.organizationCode ?? "";

/**
 * Returns the effective logged-in user role for the input-financing get-subscribers API.
 *
 * @param state - Redux root state
 * @returns Role string (e.g. Agent, Organization, MemberShip)
 */
export const selectCurrentLoggedInUserRole = (state: RootState): string =>
  getEffectiveRole(state.auths.roles ?? EMPTY_ROLES, state.auths.activeRole);

export const authReducer = AuthSlice.reducer;
