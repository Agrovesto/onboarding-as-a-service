import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';

import OrganizationFarmerDetailsPage from '@/features/Organization/FarmersManagement/OrganizationFarmerDetailsPage';
import { mapOrganizationFarmerDetailsToProfile, mapOrganizationFarmerFarms } from '@/features/shared/farmerView/mappers';
import { FarmListItem } from '@/services/agent/type';
import { getOrganizationFarmerDetails } from '@/services/organization';
import type { FarmerDetailDto, FarmerProfileDto } from '@/services/shared/type';

const ViewOrganizationFarmer = () => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const [farmerData, setFarmerData] = useState<FarmerProfileDto | null>(null);
  const [farmerDetailRaw, setFarmerDetailRaw] = useState<FarmerDetailDto | null>(null);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!farmerUserId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const response = await getOrganizationFarmerDetails({ userId: farmerUserId });
        setFarmerData(mapOrganizationFarmerDetailsToProfile(response));
        setFarmerDetailRaw(response);
        setFarms(mapOrganizationFarmerFarms(response));
      } catch (error) {
        console.error('Error fetching organization farmer details:', error);
        toast.error('Failed to load farmer details');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [farmerUserId]);

  return (
    <OrganizationFarmerDetailsPage
      basePath="/organization"
      farmerProfile={farmerData}
      farmerDetailRaw={farmerDetailRaw}
      farms={farms}
      isLoading={isLoading}
      pageTitle="Farmers"
      membershipSectionTitle="Organization Linked Memberships"
    />
  );
};

export default ViewOrganizationFarmer;
