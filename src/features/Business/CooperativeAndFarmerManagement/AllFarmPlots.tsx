import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Polygon, Popup, useMap } from "react-leaflet";
import L, { LatLngExpression } from "leaflet";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MapPinCheck } from "lucide-react";
import { useSelector } from "react-redux";

import { FarmPlot } from "@/services/shared/farmplottype";
import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import { Cooperatives } from "@/services/admin/cooperatives/types";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";

export default function AllFarmPlots() {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [selectedCoop, setSelectedCoop] = useState<string>("0");
  const [focusPlot, setFocusPlot] = useState<FarmPlot | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch cooperatives
  useEffect(() => {
    if (!businessCode) return;
    const getCooperatives = async () => {
      try {
        const response = await cooperativeApis.getCooperatives({
          businessCode,
        });
        setCooperatives(response.data || []);
      } catch (err) {
        console.error(err);
        setCooperatives([]);
      }
    };
    getCooperatives();
  }, [businessCode]);

  // Fetch farm plots whenever selectedCoop changes
  useEffect(() => {
    if (!businessCode) return;
    const getPlots = async () => {
      try {
        const params = { businessCode, cooperativeId: Number(selectedCoop) };
        const response = await farmvisitationApis.fetchCooperativeFarm(params);
        setPlots(response.data || []);
      } catch (err) {
        console.error(err);
        setPlots([]);
      } finally {
        setIsLoading(false);
      }
    };
    getPlots();
  }, [businessCode, selectedCoop]);

  // Helper: map cooperativeId to name
  const getCooperativeName = (id: number) =>
    cooperatives.find((c) => c.id === id)?.name || `Coop ${id}`;

  // Filter plots
  const visiblePlots =
    Number(selectedCoop) === 0
      ? plots
      : plots.filter((p) => p.cooperativeId === Number(selectedCoop));

  // Map bounds
  const allCoords: LatLngExpression[] = visiblePlots.flatMap((plot) =>
    plot.coordinates.map((c) => [c.latitude, c.longitude] as LatLngExpression)
  );
  const bounds = allCoords.length
    ? L.latLngBounds(allCoords)
    : L.latLngBounds([
        [0, 0],
        [0, 0],
      ]);

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="p-4 space-y-6">
        {/* Header, Filter, Map New */}
        <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
          <h2 className="font-bold text-lg">Cooperative Farm Plots</h2>

          <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() =>
              navigate(
                "/business/cooperative-and-farmer-management/add-farm-plot"
              )
            }
          >
            <MapPinCheck size={16} /> Map new farmland
          </button>

          <select
            value={selectedCoop}
            onChange={(e) => setSelectedCoop(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="0">All Cooperatives</option>
            {cooperatives.map((coop) => (
              <option key={coop.id} value={coop.id}>
                {coop.name || `Coop ${coop.id}`}
              </option>
            ))}
          </select>
        </div>

        {/* Loading or No Plots */}
        {isLoading ? (
          <p className="p-4">Loading...</p>
        ) : visiblePlots.length === 0 ? (
          <p className="p-4">No farm plots found for this cooperative.</p>
        ) : (
          <>
            {/* Map */}
            <MapContainer
              bounds={bounds}
              style={{ height: "50vh", width: "100%" }}
              scrollWheelZoom={true}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <FitBounds bounds={bounds} focusPlot={focusPlot} />

              {visiblePlots.map((plot, i) => (
                <Polygon
                  key={i}
                  positions={plot.coordinates.map((c) => [
                    c.latitude,
                    c.longitude,
                  ])}
                  pathOptions={{
                    color: getColorByCooperative(
                      getCooperativeName(plot.cooperativeId)
                    ),
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="space-y-1">
                      <strong>{getCooperativeName(plot.cooperativeId)}</strong>
                      <p>Farmer: {plot.farmerName}</p>
                      <p>Location: {plot.farmLocation}</p>
                    </div>
                  </Popup>
                </Polygon>
              ))}
            </MapContainer>

            {/* Table */}
            <div className="overflow-x-auto mt-4">
              <table className="table-auto w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-3 py-2">
                      Cooperative
                    </th>
                    <th className="border border-gray-300 px-3 py-2">Farmer</th>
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
                  {visiblePlots.map((plot, i) => (
                    <tr
                      key={i}
                      className="text-center cursor-pointer hover:bg-gray-100"
                      onClick={() => setFocusPlot(plot)}
                    >
                      <td className="border border-gray-300 px-3 py-2">
                        {getCooperativeName(plot.cooperativeId)}
                      </td>
                      <td className="border border-gray-300 px-3 py-2">
                        {plot.farmerName}
                      </td>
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
        )}
      </div>
    </div>
  );
}

// Fit map bounds and zoom to selected plot if provided
function FitBounds({
  bounds,
  focusPlot,
}: {
  bounds: L.LatLngBounds;
  focusPlot: FarmPlot | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (focusPlot && focusPlot.coordinates.length > 0) {
      const plotBounds = L.latLngBounds(
        focusPlot.coordinates.map(
          (c) => [c.latitude, c.longitude] as LatLngExpression
        )
      );
      map.fitBounds(plotBounds, { padding: [50, 50] });
    } else if (bounds.isValid()) {
      map.fitBounds(bounds);
    }
  }, [bounds, focusPlot, map]);
  return null;
}

// Assign color based on cooperative
function getColorByCooperative(name: string) {
  const colors = [
    "#2E86AB",
    "#28B463",
    "#CA6F1E",
    "#9B59B6",
    "#E74C3C",
    "#16A085",
  ];
  const hash = name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return colors[hash % colors.length];
}
