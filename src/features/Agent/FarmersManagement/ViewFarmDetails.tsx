import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { getFarmDetails, getFarmerFarm } from '@/services/agent';
import { FarmListItem } from '@/services/agent/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewFarmDetails = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmDetailsPage
      basePath="/agent"
      loadFarmDetails={({ farmId }) =>
        businessCode ? getFarmDetails({ businessCode, farmId }).then((response) => response.data ?? response) : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerId }) =>
        businessCode && farmerId
          ? getFarmerFarm({ businessCode, farmerId }).then((response) =>
              Array.isArray(response.data) ? response.data : ((response.data as { data?: FarmListItem[] }).data ?? [])
            )
          : Promise.resolve([])
      }
    />
  );
};

export default ViewFarmDetails;
