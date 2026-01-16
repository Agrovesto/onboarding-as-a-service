import { FarmerDetailDto } from "@/services/shared/type";
import { forwardRef } from "react";
import FarmerInfoTab from "./FarmerInfoTab";
import FarmPlotTab from "./FarmPlotTab";
import VisitationLogTab from "./VisitationLogTab";

const PrintFarmerDetail = forwardRef<
  HTMLDivElement,
  { data: FarmerDetailDto; activeTab: string }
>(({ data, activeTab }, ref) => {
  return (
    <div ref={ref}>
      {activeTab === "info" && <FarmerInfoTab data={data} />}
      {activeTab === "plots" && <FarmPlotTab plots={data.plotDetails} />}
      {activeTab === "visits" && <VisitationLogTab visits={data.visitations} />}
    </div>
  );
});

export default PrintFarmerDetail;
