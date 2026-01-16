import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, MapPinCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Polygon, Popup, useMap } from "react-leaflet";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

export default function CooperativeFarmPlots() {
  const navigate = useNavigate();
  const [plots, setPlots] = useState<any[]>([]);
  const { cooperativeId } = useParams();
  const businessCode = useSelector(selectBusinessCode);

  const getPlots = async () => {
    try {
      const params = {
        businessCode: businessCode,
        cooperativeId: Number(cooperativeId) || 0,
      };
      const response = await farmvisitationApis.fetchCooperativeFarm(params);
      setPlots(response.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getPlots();
  }, []);

  // Component to auto-fit map bounds
  const FitBounds = ({ polygons }: { polygons: any[] }) => {
    const map = useMap();
    const allLatLngs: [number, number][] = [];
    polygons.forEach((plot) => {
      plot.coordinates.forEach((c: any) => {
        allLatLngs.push([c.latitude, c.longitude]);
      });
    });
    if (allLatLngs.length) {
      map.fitBounds(allLatLngs as any, { padding: [50, 50] });
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      <div className="flex gap-2">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <button
          className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() =>
            navigate(
              `/business/cooperative-and-farmer-management/add-farm-plot/${cooperativeId}`
            )
          }
        >
          <MapPinCheck size={16} /> Map new farmland
        </button>
      </div>

      <div className="p-4">
        <h2 className="font-bold text-lg mb-4">
          {plots[0]?.cooperativeName || "Farm"} Plots
        </h2>

        {plots.length > 0 ? (
          <>
            <MapContainer
              center={[
                plots[0].coordinates[0].latitude,
                plots[0].coordinates[0].longitude,
              ]}
              zoom={100}
              style={{ height: "70vh", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

              {plots.map((plot: any, i: number) => (
                <Polygon
                  key={i}
                  positions={plot.coordinates.map((c: any) => [
                    c.latitude,
                    c.longitude,
                  ])}
                  pathOptions={{ color: "blue" }}
                >
                  <Popup>
                    <div>
                      <p>
                        <strong>Mapped By:</strong>{" "}
                        {plot.mappedBy || plot.farmerUserId}
                      </p>
                      <p>
                        <strong>Area:</strong> {plot.areaInSqMetre?.toFixed(2)}{" "}
                        m² ({(plot.areaInSqMetre! / 10000).toFixed(4)} ha)
                      </p>
                      <p>
                        <strong>Farm Location:</strong> {plot.farmLocation},{" "}
                        {plot.farmWard}, {plot.farmLga}, {plot.farmState}
                      </p>
                    </div>
                  </Popup>
                </Polygon>
              ))}

              <FitBounds polygons={plots} />
            </MapContainer>

            {/* Table */}
            <div className="overflow-x-auto mt-4">
              <table className="table-auto w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-3 py-2">
                      Location
                    </th>
                    <th className="border border-gray-300 px-3 py-2">
                      # Coordinates
                    </th>
                    <th className="border border-gray-300 px-3 py-2">
                      Area (m²)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plots.map((plot: any, i: number) => (
                    <tr
                      key={i}
                      className="text-center cursor-pointer hover:bg-gray-100"
                    >
                      <td className="border border-gray-300 px-3 py-2">
                        {plot.farmLocation}
                      </td>
                      <td className="border border-gray-300 px-3 py-2">
                        {plot.coordinates.length}
                      </td>
                      <td className="border border-gray-300 px-3 py-2">
                        {plot.areaInSqMetre?.toFixed(2) ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="p-4">No farm plots found for this cooperative.</p>
        )}
      </div>
    </div>
  );
}
