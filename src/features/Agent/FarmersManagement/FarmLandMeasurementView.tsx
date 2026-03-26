import { useSelector } from 'react-redux';

import FarmLandMeasurementPage from '@/components/farmer/FarmLandMeasurementPage';
import { getFarmDetails } from '@/services/agent';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const FarmLandMeasurementView = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmLandMeasurementPage
      basePath="/agent"
      loadFarmDetails={({ farmId }) =>
        businessCode ? getFarmDetails({ businessCode, farmId }).then((response) => response.data ?? response) : Promise.resolve(null)
      }
    />
  );
};

export default FarmLandMeasurementView;
