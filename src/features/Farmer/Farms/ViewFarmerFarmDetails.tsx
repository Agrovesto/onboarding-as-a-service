import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { getFarmDetails, getFarmerFarm, normalizeFarmerFarmList } from '@/services/agent';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewFarmerFarmDetails = () => {
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser);

  return (
    <FarmDetailsPage
      basePath="/farmer"
      farmsListPath="/farmer/farms"
      getLandMeasurementPath={(farmId) => `/farmer/farms/${farmId}/land-measurement`}
      loadFarmDetails={({ farmId }) =>
        businessCode
          ? getFarmDetails({ businessCode, farmId }).then((response) => response.data)
          : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerId }) =>
        businessCode
          ? getFarmerFarm({ businessCode, farmerId: farmerId ?? user?.id ?? '' }).then((response) =>
              normalizeFarmerFarmList(response),
            )
          : Promise.resolve([])
      }
    />
  );
};

export default ViewFarmerFarmDetails;
