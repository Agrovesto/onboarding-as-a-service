import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import OrganizationFarmerDetailsPage from '@/features/Organization/FarmersManagement/OrganizationFarmerDetailsPage';
import { getOrganizationFarmerDetails } from '@/services/organization';
import type { GetOrganizationFarmerDetailResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewOrganizationMembershipFarmer = () => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const [farmerDetailRaw, setFarmerDetailRaw] = useState<GetOrganizationFarmerDetailResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const businessCode = useSelector(selectBusinessCode);

  const loadFarmerDetail = useCallback(async (): Promise<void> => {
    if (!farmerUserId || !businessCode) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const response = await getOrganizationFarmerDetails({ userId: farmerUserId, businessCode });
      setFarmerDetailRaw(response.data);
    } catch (error) {
      console.error('Error fetching organization farmer details:', error);
      toast.error('Failed to load farmer details');
      setFarmerDetailRaw(null);
    } finally {
      setIsLoading(false);
    }
  }, [farmerUserId, businessCode]);

  useEffect(() => {
    void loadFarmerDetail();
  }, [loadFarmerDetail]);

  return (
    <OrganizationFarmerDetailsPage
      basePath="/organization/membership"
      farmerDetailRaw={farmerDetailRaw}
      isLoading={isLoading}
      pageTitle="Membership Farmer"
      membershipSectionTitle="Membership information"
      businessCode={businessCode}
      onFarmerUpdated={loadFarmerDetail}
    />
  );
};

export default ViewOrganizationMembershipFarmer;
