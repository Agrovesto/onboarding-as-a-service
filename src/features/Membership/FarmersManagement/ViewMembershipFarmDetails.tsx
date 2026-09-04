import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { mapMembershipFarms } from '@/features/shared/farmerView/mappers';
import { getFarmDetails } from '@/services/agent';
import { getMembershipFarmerDetails } from '@/services/membership';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewMembershipFarmDetails = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmDetailsPage
      basePath="/membership"
      loadFarmDetails={({ farmId }) =>
        businessCode
          ? getFarmDetails({ businessCode, farmId }).then((response) => response.data)
          : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerUserId }) =>
        farmerUserId
          ? getMembershipFarmerDetails({ userId: farmerUserId }).then((response) => mapMembershipFarms(response))
          : Promise.resolve([])
      }
    />
  );
};

export default ViewMembershipFarmDetails;
