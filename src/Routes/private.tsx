import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

import SelectOrganizationModal from '@/features/AuthPages/components/SelectOrganizationModal';
import {
  selectActiveOrganization,
  selectOrganizations,
  selectToken,
  setActiveOrganization,
  type OrganizationDto,
} from '@/states/slices/authReducer';

interface PrivateRoutesProps {
  children: React.ReactNode;
}

/**
 * Requires an auth token. When the user has multiple organizations and none
 * is active yet, blocks the app behind the organization picker.
 */
export const PrivateRoutes = (props: PrivateRoutesProps) => {
  const { children } = props;
  const dispatch = useDispatch();
  const location = useLocation();
  const token = useSelector(selectToken);
  const organizations = useSelector(selectOrganizations);
  const activeOrganization = useSelector(selectActiveOrganization);

  useEffect(() => {
    if (
      organizations.length === 1 &&
      activeOrganization == null &&
      organizations[0] != null
    ) {
      dispatch(setActiveOrganization(organizations[0]));
    }
  }, [organizations, activeOrganization, dispatch]);

  if (!token) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  const needsOrganizationSelection =
    organizations.length > 1 && activeOrganization == null;

  const handleSelectOrganization = (organization: OrganizationDto): void => {
    dispatch(setActiveOrganization(organization));
  };

  return (
    <>
      {needsOrganizationSelection ? (
        <SelectOrganizationModal
          isOpen
          organizations={organizations}
          onSelect={handleSelectOrganization}
          required
        />
      ) : null}
      {needsOrganizationSelection ? null : children}
    </>
  );
};
