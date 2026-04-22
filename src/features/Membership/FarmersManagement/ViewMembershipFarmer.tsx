import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import MembershipFarmerDetailsPage from '@/features/Membership/FarmersManagement/MembershipFarmerDetailsPage';
import {
  mapMembershipFarmerDetailsToProfile,
  mapMembershipFarms,
  mapMembershipWalletToViewData,
} from '@/features/shared/farmerView/mappers';
import { FarmListItem } from '@/services/agent/type';
import { getMembershipFarmerDetails } from '@/services/membership';
import type { MembershipWalletViewData } from '@/services/membership/type';
import { FarmerProfileDto } from '@/services/shared/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewMembershipFarmer = () => {
  const { farmerUserId } = useParams<{ farmerUserId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [farmerData, setFarmerData] = useState<FarmerProfileDto | null>(null);
  const [farms, setFarms] = useState<FarmListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [walletData, setWalletData] = useState<MembershipWalletViewData | null>(null);

  const fetchMembershipFarmer = useCallback(
    async (options: { showGlobalLoading: boolean }): Promise<void> => {
      if (!farmerUserId) {
        return;
      }
      if (options.showGlobalLoading) {
        setIsLoading(true);
      }
      try {
        const response = await getMembershipFarmerDetails({ userId: farmerUserId });
        setFarmerData(mapMembershipFarmerDetailsToProfile(response));
        setFarms(mapMembershipFarms(response));
        setWalletData(mapMembershipWalletToViewData(response.wallet ?? null));
      } catch (error) {
        console.error('Error fetching membership farmer details:', error);
        toast.error(
          options.showGlobalLoading ? 'Failed to load farmer details' : 'Failed to refresh farmer details',
        );
      } finally {
        if (options.showGlobalLoading) {
          setIsLoading(false);
        }
      }
    },
    [farmerUserId],
  );

  useEffect(() => {
    if (!farmerUserId) {
      setIsLoading(false);
      return;
    }
    void fetchMembershipFarmer({ showGlobalLoading: true });
  }, [farmerUserId, fetchMembershipFarmer]);

  return (
    <MembershipFarmerDetailsPage
      basePath="/membership"
      farmerData={farmerData}
      farms={farms}
      isLoading={isLoading}
      walletData={walletData}
      isWalletLoading={isLoading}
      pageTitle="Farmers"
      membershipSectionTitle="Membership Information"
      allowFarmerProfileEdits
      businessCode={businessCode}
      onFarmerUpdated={() => void fetchMembershipFarmer({ showGlobalLoading: false })}
    />
  );
};

export default ViewMembershipFarmer;
