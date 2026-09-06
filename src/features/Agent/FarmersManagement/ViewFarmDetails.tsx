import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { getFarmDetails, getFarmerFarm, normalizeFarmerFarmList } from '@/services/agent';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewFarmDetails = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmDetailsPage
      basePath="/agent"
      loadFarmDetails={({ farmId }) =>
        businessCode
          ? getFarmDetails({ businessCode, farmId }).then((response) => response.data)
          : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerId }) =>
        businessCode && farmerId
          ? getFarmerFarm({ businessCode, farmerId }).then((response) =>
              normalizeFarmerFarmList(response),
            )
          : Promise.resolve([])
      }
    />
  );
};

export default ViewFarmDetails;
