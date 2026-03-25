import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { mapOrganizationFarmerFarms } from '@/features/shared/farmerView/mappers';
import { getOrganizationFarmDetails, getOrganizationFarmerDetails } from '@/services/organization';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewOrganizationFarmDetails = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmDetailsPage
      basePath="/organization"
      loadFarmDetails={({ farmId }) =>
        businessCode
          ? getOrganizationFarmDetails({ businessCode, farmId }).then((data) => data ?? null)
          : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerUserId }) =>
        farmerUserId
          ? getOrganizationFarmerDetails({ userId: farmerUserId }).then((response) =>
              mapOrganizationFarmerFarms(response),
            )
          : Promise.resolve([])
      }
    />
  );
};

export default ViewOrganizationFarmDetails;
