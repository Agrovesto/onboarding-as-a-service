import { useSelector } from 'react-redux';

import FarmLandMeasurementPage from '@/components/farmer/FarmLandMeasurementPage';
import { getFarmDetails } from '@/services/agent';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const FarmerFarmLandMeasurementView = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmLandMeasurementPage
      basePath="/farmer"
      farmsListPath="/farmer/farms"
      getFarmDetailsPath={(farmId) => `/farmer/farms/${farmId}`}
      loadFarmDetails={({ farmId }) =>
        businessCode ? getFarmDetails({ businessCode, farmId }).then((r) => r.data ?? r) : Promise.resolve(null)
      }
    />
  );
};

export default FarmerFarmLandMeasurementView;
