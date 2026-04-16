import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import OrganizationFarmerDetailsPage from '@/features/Organization/FarmersManagement/OrganizationFarmerDetailsPage';
import { getOrganizationFarmerDetails } from '@/services/organization';
import type { GetOrganizationFarmerDetailResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewOrganizationFarmer = () => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const [farmerDetailRaw, setFarmerDetailRaw] = useState<GetOrganizationFarmerDetailResponse['data'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const businessCode = useSelector(selectBusinessCode);

  const loadFarmerDetail = useCallback(
    async (options?: { silent?: boolean }): Promise<void> => {
      if (!farmerUserId || !businessCode) {
        if (!options?.silent) {
          setIsLoading(false);
        }
        return;
      }

      try {
        if (!options?.silent) {
          setIsLoading(true);
        }
        const response = await getOrganizationFarmerDetails({ userId: farmerUserId, businessCode });
        setFarmerDetailRaw(response.data);
      } catch (error) {
        console.error('Error fetching organization farmer details:', error);
        if (options?.silent) {
          toast.error('Failed to refresh farmer details');
        } else {
          toast.error('Failed to load farmer details');
          setFarmerDetailRaw(null);
        }
      } finally {
        if (!options?.silent) {
          setIsLoading(false);
        }
      }
    },
    [farmerUserId, businessCode],
  );

  useEffect(() => {
    void loadFarmerDetail();
  }, [loadFarmerDetail]);

  const refetchFarmerDetailSilently = useCallback(async (): Promise<void> => {
    await loadFarmerDetail({ silent: true });
  }, [loadFarmerDetail]);

  return (
    <OrganizationFarmerDetailsPage
      basePath="/organization"
      farmerDetailRaw={farmerDetailRaw}
      isLoading={isLoading}
      pageTitle="Farmers"
      membershipSectionTitle="Membership information"
      businessCode={businessCode}
      onFarmerUpdated={refetchFarmerDetailSilently}
    />
  );
};

export default ViewOrganizationFarmer;
