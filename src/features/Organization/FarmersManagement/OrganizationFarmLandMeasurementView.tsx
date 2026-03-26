import { useSelector } from 'react-redux';

import FarmLandMeasurementPage from '@/components/farmer/FarmLandMeasurementPage';
import { getOrganizationFarmDetails } from '@/services/organization';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const OrganizationFarmLandMeasurementView = () => {
  const businessCode = useSelector(selectBusinessCode);

  return (
    <FarmLandMeasurementPage
      basePath="/organization"
      loadFarmDetails={({ farmId }) =>
        businessCode
          ? getOrganizationFarmDetails({ businessCode, farmId }).then((data) => data ?? null)
          : Promise.resolve(null)
      }
    />
  );
};

export default OrganizationFarmLandMeasurementView;
