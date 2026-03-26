import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import ReadOnlyFarmerDetailsPage from '@/components/farmer/ReadOnlyFarmerDetailsPage';
import { mapMembershipFarmerDetailsToProfile, mapMembershipFarms } from '@/features/shared/farmerView/mappers';
import { FarmListItem } from '@/services/agent/type';
import { getMembershipFarmerDetails } from '@/services/membership';
import { sharedApis } from '@/services/shared';
import { FarmerProfileDto } from '@/services/shared/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewMembershipFarmer = () => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [farmerData, setFarmerData] = useState<FarmerProfileDto | null>(null);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [walletData, setWalletData] = useState<{ accountBalance?: number; walletProvider?: string } | null>(null);
  const [isWalletLoading, setIsWalletLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!farmerUserId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const response = await getMembershipFarmerDetails({ userId: farmerUserId });
        setFarmerData(mapMembershipFarmerDetailsToProfile(response));
        setFarms(mapMembershipFarms(response));
      } catch (error) {
        console.error('Error fetching membership farmer details:', error);
        toast.error('Failed to load farmer details');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [farmerUserId]);

  useEffect(() => {
    const loadWallet = async () => {
      if (!farmerUserId || !businessCode) return;

      try {
        setIsWalletLoading(true);
        const env = import.meta.env.VITE_ENV ?? 'production';
        const response = await sharedApis.getUserWallet({ userId: farmerUserId, businessCode, env });
        setWalletData(response.data.data ?? null);
      } catch (error) {
        console.error('Error fetching wallet data:', error);
      } finally {
        setIsWalletLoading(false);
      }
    };

    void loadWallet();
  }, [farmerUserId, businessCode]);

  return (
    <ReadOnlyFarmerDetailsPage
      basePath="/membership"
      farmerData={farmerData}
      farms={farms}
      isLoading={isLoading}
      walletData={walletData}
      isWalletLoading={isWalletLoading}
      pageTitle="Farmers"
      membershipSectionTitle="Membership Information"
    />
  );
};

export default ViewMembershipFarmer;
