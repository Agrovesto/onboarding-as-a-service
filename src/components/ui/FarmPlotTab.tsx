import { FarmerDetailDto } from "@/services/shared/type";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
export default function FarmPlotTab({
  plots,
}: {
  plots: FarmerDetailDto["plotDetails"];
}) {
  return (
    <div>
      {plots.length > 0 ? (
        <table className="w-full border">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 border">Plot</th>
              <th className="p-2 border">Size (sq)</th>
              <th className="p-2 border">Size (ha)</th>
              <th className="p-2 border">State</th>
              <th className="p-2 border">Lga</th>
              <th className="p-2 border">Location</th>
              <th className="p-2 border">Coordinate Taken By</th>

              <th className="p-2 border">Coordinate 1 (lg/lt)</th>
              <th className="p-2 border">Coordinate 2</th>
              <th className="p-2 border">Coordinate 3</th>
              <th className="p-2 border">Coordinate 4</th>
              <th className="p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {plots.map((p, i) => (
              <tr key={i}>
                <td className="p-2 border">{p?.farmLocation}</td>
                <td className="p-2 border">{p?.areaInSqMetre}</td>
                <td className="p-2 border">{p?.areaInHectare}</td>
                <td className="p-2 border">{p?.farmState}</td>
                <td className="p-2 border">{p?.farmLga}</td>
                <td className="p-2 border">{p?.farmLocation}</td>
                <td className="p-2 border">{p?.coordinateTakenBy}</td>

                <td className="p-2 border">
                  ({p?.longitude1}) ({p?.latitude1})
                </td>

                <td className="p-2 border">
                  ({p?.longitude2}) ({p?.latitude2})
                </td>

                <td className="p-2 border">
                  ({p?.longitude3}) ({p?.latitude4})
                </td>

                <td className="p-2 border">
                  ({p?.longitude4}) ({p?.latitude4})
                </td>
                <td className="p-2 flex gap-2">
                  <Button size="sm" className="bg-green-500 text-white p-1">
                    <Check size={16} />
                  </Button>
                  <Button size="sm" className="bg-red-500 text-white p-1">
                    <X size={16} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No plots recorded.</p>
      )}
    </div>
  );
}
