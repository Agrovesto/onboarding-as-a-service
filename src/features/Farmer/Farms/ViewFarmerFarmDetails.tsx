import { useSelector } from 'react-redux';

import FarmDetailsPage from '@/components/farmer/FarmDetailsPage';
import { getFarmDetails, getFarmerFarm } from '@/services/agent';
import { FarmListItem } from '@/services/agent/type';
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
        businessCode ? getFarmDetails({ businessCode, farmId }).then((response) => response.data ?? response) : Promise.resolve(null)
      }
      loadFarmerFarms={({ farmerId }) =>
        businessCode
          ? getFarmerFarm({ businessCode, farmerId: farmerId ?? user?.id ?? '' }).then((response) =>
            Array.isArray(response.data) ? response.data : ((response.data as { data?: FarmListItem[] }).data ?? [])
          )
          : Promise.resolve([])
      }
    />
  );
};

export default ViewFarmerFarmDetails;
