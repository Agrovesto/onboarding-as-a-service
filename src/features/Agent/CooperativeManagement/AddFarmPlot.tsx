import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
  WardResponse,
  Wards,
} from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";
import { ArrowLeft, ChevronDown, Loader2, Search } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import shp from "shpjs";
import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";

interface Coordinate {
  lat: number;
  lng: number;
}

const AddFarmPlot = () => {
  const [mode, setMode] = useState<"automatic" | "external" | null>(null);
  const [automaticMode, setAutomaticMode] = useState<"edges" | "walk" | null>(
    null
  );
  const [externalMode, setExternalMode] = useState<"single" | "bulk" | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);

  const { farmerId } = useParams();
  const navigate = useNavigate();
  const [coords, setCoords] = useState<Coordinate[]>([]);
  const [bulkText, setBulkText] = useState("");
  const [watchId, setWatchId] = useState<number | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(""); // 👈 floating message

  const [currentEdge, setCurrentEdge] = useState(0); // 👈 track which edge we’re capturing
  const businessCode = useSelector(selectBusinessCode);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();
  const [stateSearchTerm, setStateSearchTerm] = useState("");

  const [wardSearchTerm, setWardSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const [geoJsonFileName, setGeoJsonFileName] = useState<string>("");
  // const [selectedOwner, setSelectedOwner] = useState("");

  const [formData, setFormData] = useState({
    farmLocation: "",
    farmState: "",
    farmLga: "",
    farmWard: "",
    ownershipType: "",
    farmName: "",
  });

  //   const handleOwnerShipChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //     const ownershipType = e.target.value;
  //     setSelectedOwner(ownershipType);
  //     setFormData((prev) => ({
  //       ...prev,
  //       ownershipType,
  //     }));
  //   };

  const getStates = async () => {
    try {
      const response: StatesResponse = await sharedApis.getStates();
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getStates();
  }, []);

  const filteredStates = states?.length
    ? states.filter((state: States) =>
        state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
      )
    : [];

  const filteredLgas = cities?.length
    ? cities.filter((lga: Cities) =>
        lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
      )
    : [];

  const filteredWards = wards?.length
    ? wards.filter((ward: Wards) =>
        ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
      )
    : [];

  const getWards = async () => {
    try {
      const response: WardResponse = await sharedApis.getWards(
        Number(selectedLga?.lgaId)
      );
      setWards(response.data);
    } catch (error) {
      console.error("Error fetching wards:", error);
    }
  };

  useEffect(() => {
    if (selectedLga) {
      getWards();
    }
  }, [selectedLga]);

  const getCities = async () => {
    try {
      const response: CitiesResponse = await sharedApis.getCities(
        Number(selectedState?.stateId)
      );
      setCities(response.data);
    } catch (error) {
      console.error("Error fetching cities:", error);
    }
  };

  useEffect(() => {
    if (selectedState) {
      getCities();
    }
  }, [selectedState]);
  const MIN_DISTANCE = 1;

  // --- automatic GPS (with updated 4-edge flow) ---
  const getCurrentPosition = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }

    if (automaticMode === "edges") {
      // If already have 4, stop
      if (coords.length >= 4) {
        setStatusMessage("✅ All 4 edges captured. Polygon ready!");
        setShowPopup(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const newCoord = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setCoords((prev) => {
            const updated = [...prev, newCoord];
            const edgeNum = updated.length;
            if (edgeNum < 4) {
              setStatusMessage(
                `📍 Captured edge ${edgeNum}. Move and capture edge ${
                  edgeNum + 1
                } of 4`
              );
            } else {
              setStatusMessage("✅ All 4 edges captured! Polygon plotted.");
              setTimeout(() => setStatusMessage(""), 2500);
            }
            return updated;
          });
          setCurrentEdge((prev) => prev + 1);
          setShowPopup(false); // hide popup so user can click map or move
        },
        (err) => alert("Failed to get location: " + err.message),
        { enableHighAccuracy: true }
      );
    } else if (automaticMode === "walk") {
      setShowPopup(false);
      const id = navigator.geolocation.watchPosition(
        (pos) => {
          const newCoord = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          const lastCoord = coords[coords.length - 1];
          if (!lastCoord || getDistance(lastCoord, newCoord) >= MIN_DISTANCE) {
            setCoords((prev) => [...prev, newCoord]);
          }
        },
        (err) => alert("Failed to get location: " + err.message),
        { enableHighAccuracy: true, maximumAge: 0 }
      );
      setWatchId(id);
      setStatusMessage("🚶 Walking mode active — tracking path...");
    }
  };

  const stopWalkAround = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
      setStatusMessage("🛑 Walking stopped. Path captured.");
    }
  };

  // --- EXTERNAL GPS ---
  // const addManualCoord =  (lat: number, lng: number) => {
  //   setCoords((prev) => [...prev, { lat, lng }]);
  //   setShowPopup(false);
  // setCoords((prev) => {
  //     const updated = [...prev, { lat, lng }];
  //     setStatusMessage(`📍 Added coordinate ${updated.length}`);
  //     setTimeout(() => setStatusMessage(""), 1400);
  //     return updated;
  //   });
  // };
  const addManualCoord = (lat: number, lng: number) => {
    // Add coordinate and keep the popup open so user can add multiple entries
    setCoords((prev) => {
      const updated = [...prev, { lat, lng }];
      setStatusMessage(`📍 Added coordinate ${updated.length}`);
      setTimeout(() => setStatusMessage(""), 1400);
      return updated;
    });
    // intentionally do NOT call setShowPopup(false) here so the modal remains open
  };
  const plotBulkCoords = () => {
    const lines = bulkText
      .split(/[\n;]+/)
      .map((line) => line.trim())
      .filter(Boolean);

    const parsed: Coordinate[] = [];

    lines.forEach((line) => {
      const parts = line.split(/[ ,/]+/);
      if (parts.length >= 2) {
        const lat = parseFloat(parts[0]);
        const lng = parseFloat(parts[1]);
        if (!isNaN(lat) && !isNaN(lng)) parsed.push({ lat, lng });
      }
    });

    if (parsed.length === 0) {
      toast.error("No valid coordinates found.");
      return;
    }
    setShowPopup(false);
    setCoords(parsed);
  };
  const handleGeoJsonUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setGeoJsonFileName(file.name);

    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        let geojson;

        if (file.name.endsWith(".zip")) {
          // shapefile zip
          const arrayBuffer = event.target?.result as ArrayBuffer;
          geojson = await shp(arrayBuffer); // parses zip directly to GeoJSON
        } else if (
          file.name.endsWith(".json") ||
          file.name.endsWith(".geojson")
        ) {
          const text = event.target?.result as string;
          geojson = JSON.parse(text);
        } else {
          toast.error("Unsupported file type. Use .json, .geojson, or .zip");
          return;
        }

        if (!geojson.features || geojson.features.length === 0) {
          toast.error("No valid features found in the file.");
          return;
        }

        // Take first polygon for simplicity
        const polygon = geojson.features[0].geometry.coordinates[0];
        const leafletCoords = polygon.map((coord: number[]) => ({
          lat: coord[1],
          lng: coord[0],
        }));

        setCoords(leafletCoords);
        toast.success("Coordinates loaded successfully!");
      } catch (err) {
        console.error(err);
        toast.error("Failed to read the file.");
      }
    };

    if (file.name.endsWith(".zip")) {
      reader.readAsArrayBuffer(file); // required for zip files
    } else {
      reader.readAsText(file); // for json/geojson
    }
  };
  const handleSubmit = async () => {
    if (coords.length < 3) {
      toast.error("At least 3 coordinates required to form a polygon.");
      return;
    }
    console.log("edge", currentEdge);
    setIsLoading(true);
    const payload: any = {
      farmerId,
      farmLocation: formData.farmLocation,
      farmState: formData.farmState,
      farmLga: formData.farmLga,
      farmWard: formData.farmWard,
      farmName: formData.farmName,
      ownershipType: "Farmer", //formData.ownershipType,
      coordinates: coords,
      areaInHectares: getPolygonArea(coords),
      perimeterInMeters: getPerimeter(coords),
      businessCode: businessCode,
    };

    for (let i = 0; i < 4; i++) {
      payload[`latitude${i + 1}`] = coords[i]?.lat;
      payload[`longitude${i + 1}`] = coords[i]?.lng;
    }
    try {
      const result = payload;
      console.log("Trying to submit with result:", result);

      const sendRequest = await farmvisitationApis.plotFarm(
        { businessCode },
        result
      );

      if (sendRequest.succeeded) {
        toast.success("Farmland coordinates saved successfully!");

        setIsLoading(false);
      } else {
        toast.error("Failed to save coordinates.");
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error("Submit failed", err);
      toast.error("Failed to submit coordinates.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- HELPERS ---
  const getDistance = (c1: Coordinate, c2: Coordinate) => {
    const R = 6371000;
    const φ1 = (c1.lat * Math.PI) / 180;
    const φ2 = (c2.lat * Math.PI) / 180;
    const Δφ = ((c2.lat - c1.lat) * Math.PI) / 180;
    const Δλ = ((c2.lng - c1.lng) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getPolygonArea = (coords: Coordinate[]) => {
    if (coords.length < 3) return { sqm: 0, ha: 0 };
    const R = 6371000; // radius in meters
    const cartesian = coords.map(({ lat, lng }) => {
      const x = (lng * Math.PI * R * Math.cos((lat * Math.PI) / 180)) / 180;
      const y = (lat * Math.PI * R) / 180;
      return { x, y };
    });

    let sum = 0;
    for (let i = 0; i < cartesian.length; i++) {
      const j = (i + 1) % cartesian.length;
      sum += cartesian[i].x * cartesian[j].y - cartesian[j].x * cartesian[i].y;
    }

    const area_m2 = Math.abs(sum / 2);
    return {
      sqm: area_m2,
      ha: area_m2 / 10000,
    };
  };
  const area = getPolygonArea(coords);

  const getPerimeter = (coords: Coordinate[]) => {
    let total = 0;
    for (let i = 0; i < coords.length; i++) {
      const next = coords[(i + 1) % coords.length];
      total += getDistance(coords[i], next);
    }
    return total;
  };

  // --- POPUP BEHAVIOR ---
  const openPopup = (selectedMode: "automatic" | "external") => {
    setMode(selectedMode);
    setShowPopup(true);
  };
  const closePopup = () => setShowPopup(false);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      <button
        onClick={() => navigate(-1)}
        className="w-full md:w-fit flex items-center justify-center md:justify-start gap-2 px-4 py-3 md:py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        aria-label="Go back"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="p-4 space-y-4 relative">
        <h2 className="text-xl font-semibold">Map Farm Coordinates</h2>

        {/* ✅ Floating top-center guidance */}
        {statusMessage && (
          <div
            className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-black/70 text-white px-4 py-2 rounded-full text-sm shadow-md transition-opacity duration-500"
            style={{ opacity: statusMessage ? 1 : 0 }}
          >
            {statusMessage}
          </div>
        )}

        {/* MODE SELECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <p>How would you like to take the farm coordinate?</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              className={`w-full sm:w-auto px-4 py-3 sm:py-2 rounded-md transition ${
                mode === "automatic"
                  ? "bg-green-600 text-white"
                  : "bg-white border border-green-600 text-green-600"
              }`}
              onClick={() => openPopup("automatic")}
              aria-pressed={mode === "automatic"}
              aria-label="Open automatic GPS modal"
            >
              Automatic
            </Button>
            <Button
              className={`w-full sm:w-auto px-4 py-3 sm:py-2 rounded-md transition ${
                mode === "external"
                  ? "bg-green-600 text-white"
                  : "bg-white border border-green-600 text-green-600"
              }`}
              onClick={() => openPopup("external")}
              aria-pressed={mode === "external"}
              aria-label="Open manual coordinate modal"
            >
              Manual
            </Button>
            <div className="flex flex-col gap-2">
              <label className="font-medium">Upload GeoJSON file</label>
              <input
                type="file"
                accept=".json,.geojson,.zip"
                onChange={handleGeoJsonUpload}
              />
              {geoJsonFileName && (
                <p className="text-sm text-gray-600">{geoJsonFileName}</p>
              )}
            </div>
          </div>
        </div>
        {/* POPUP MODAL */}
        {showPopup && (
          <div className="absolute top-0 left-0 right-0 bottom-0 flex items-center justify-center z-[999] pointer-events-none">
            <div className="bg-white rounded-lg p-6 w-96 space-y-4 relative pointer-events-auto">
              <button
                className="text-red-500 font-bold absolute top-2 right-2"
                onClick={closePopup}
              >
                X
              </button>

              {/* AUTOMATIC GPS */}
              {mode === "automatic" && (
                <div className="space-y-4">
                  <p className="font-medium">Select Automatic GPS Mode:</p>

                  <div className="flex items-center justify-between">
                    <span>Capture 4 Edges</span>
                    <Switch
                      checked={automaticMode === "edges"}
                      onCheckedChange={() =>
                        setAutomaticMode(
                          automaticMode === "edges" ? null : "edges"
                        )
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span>Walk Around Farm</span>
                    <Switch
                      checked={automaticMode === "walk"}
                      onCheckedChange={() =>
                        setAutomaticMode(
                          automaticMode === "walk" ? null : "walk"
                        )
                      }
                    />
                  </div>

                  {automaticMode && (
                    <div className="mt-3 space-y-2 border-t pt-3">
                      {automaticMode === "edges" ? (
                        <Button
                          onClick={getCurrentPosition}
                          className="w-full sm:w-auto px-4 py-2"
                          aria-label="Capture edge"
                        >
                          {coords.length < 4
                            ? `Capture Edge ${coords.length + 1} of 4`
                            : "All 4 Captured"}
                        </Button>
                      ) : (
                        <>
                          {!watchId && (
                            <Button
                              onClick={getCurrentPosition}
                              className="w-full sm:w-auto px-4 py-2"
                              aria-label="Start walk capture"
                            >
                              Start Walk Capture
                            </Button>
                          )}
                          {watchId && (
                            <Button
                              variant="destructive"
                              onClick={stopWalkAround}
                              className="w-full sm:w-auto px-4 py-2"
                              aria-label="Stop walk capture"
                            >
                              Stop Walk Capture
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* EXTERNAL GPS */}
              {mode === "external" && (
                <ExternalGpsSection
                  externalMode={externalMode}
                  setExternalMode={setExternalMode}
                  bulkText={bulkText}
                  setBulkText={setBulkText}
                  addManualCoord={addManualCoord}
                  plotBulkCoords={plotBulkCoords}
                  closePopup={closePopup}
                />
              )}
            </div>
          </div>
        )}

        {/* MAP DISPLAY */}
        {coords.length > 0 && (
          <div className="space-y-2">
            <MapContainer
              center={[coords[0].lat, coords[0].lng]}
              zoom={50}
              style={{
                height: "50vh",
                width: "100%",
                minHeight: "400px",
                borderRadius: "0.5rem",
              }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {coords.map((c, i) => (
                <Marker
                  key={i}
                  position={[c.lat, c.lng]}
                  icon={L.icon({
                    iconUrl:
                      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                  })}
                >
                  <Popup>Point {i + 1}</Popup>
                </Marker>
              ))}
              {coords.length >= 3 && (
                <Polygon
                  positions={coords.map((c) => [c.lat, c.lng])}
                  pathOptions={{ color: "green" }}
                />
              )}
            </MapContainer>

            {coords.length >= 3 && (
              <div className="p-3 border rounded-md bg-gray-50 shadow-sm">
                <p className="text-sm">
                  Area: <strong>{area.ha.toFixed(2)} ha</strong> /{" "}
                  <strong>{area.sqm.toFixed(2)} m²</strong>
                </p>
                <p className="text-sm">
                  Perimeter:{" "}
                  <strong>{(getPerimeter(coords) / 1000).toFixed(2)} km</strong>
                </p>
              </div>
            )}
          </div>
        )}

        {/* FARM DETAILS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* farm state */}

          {/* <div className="relative">
            <label htmlFor="gender" className="text-sm font-medium">
              Select Farm Ownership Type
            </label>
            <select
              id="ownershipType"
              name="ownershipType"
              value={selectedOwner}
              onChange={handleOwnerShipChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Select a type</option>
              {["Farmer", "Cooperative", "Community"].map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>
          </div> */}

          <div className="relative">
            <label className="font-medium">Farm Name</label>
            <input
              type="text"
              placeholder="Enter your farm name "
              className="w-full p-2 border rounded-lg border-green-500 focus:border-green-500 focus:ring-green-500 focus:ring-2 outline-none"
              value={formData.farmName}
              onChange={handleChange}
              name="farmName"
            />
          </div>
          <div className="relative">
            <label
              htmlFor="farmState"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select state
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
            >
              <input
                type="text"
                id="farmState"
                name="farmState"
                value={selectedState?.state || ""}
                className={`w-full py-2 text-primary font-medium bg-transparent focus:outline-none placeholder-gray-400`}
                placeholder="Search or select state"
                readOnly
              />

              <ChevronDown className="text-gray-400" />
            </div>

            {isStateDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={stateSearchTerm}
                      onChange={(e) => setStateSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search states..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredStates.map((st) => (
                  <div
                    key={st.state}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedState(st);
                      setFormData((prev) => ({ ...prev, farmState: st.state }));
                      setIsStateDropdownOpen(false);
                      setStateSearchTerm("");
                    }}
                  >
                    {st.state}
                  </div>
                ))}
                {filteredStates.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No state found</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label
              htmlFor="farmLga"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select Lga
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
            >
              <input
                type="text"
                id="farmLga"
                name="farmLga"
                value={selectedLga?.name ? selectedLga.name : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  stateSearchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select lga"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>

            {isLgaDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={lgaSearchTerm}
                      onChange={(e) => setLgaSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search lga..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredLgas.map((lga) => (
                  <div
                    key={lga.name}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedLga(lga);
                      setFormData((prev) => ({ ...prev, farmLga: lga.name }));
                      setIsLgaDropdownOpen(false);
                      setLgaSearchTerm("");
                    }}
                  >
                    {lga.name}
                  </div>
                ))}
                {filteredLgas.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No lga found</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label
              htmlFor="farmWard"
              className="block text-sm font-medium text-primary50 mb-1"
            >
              Select Ward
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
            >
              <input
                type="text"
                id="farmWard"
                name="farmWard"
                value={selectedWard?.name ? selectedWard.name : ""}
                className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                  stateSearchTerm ? "text-gray-800" : "text-gray-500"
                }`}
                placeholder="Search or select ward"
                readOnly
              />
              <ChevronDown className="text-gray-400" />
            </div>

            {isWardDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      value={wardSearchTerm}
                      onChange={(e) => setWardSearchTerm(e.target.value)}
                      className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                      placeholder="Search lga..."
                    />
                    <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  </div>
                </div>
                {filteredWards.map((wd) => (
                  <div
                    key={wd.name}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedWard(wd);
                      setFormData((prev) => ({ ...prev, farmWard: wd.name }));
                      setIsWardDropdownOpen(false);
                      setWardSearchTerm("");
                    }}
                  >
                    {wd.name}
                  </div>
                ))}
                {filteredWards.length === 0 && (
                  <div className="px-4 py-2 text-gray-500">No ward found</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="font-medium">Farm Location</label>
            <input
              type="text"
              placeholder="Enter your farm location"
              className="w-full p-2 border rounded-lg border-green-500 focus:border-green-500 focus:ring-green-500 focus:ring-2 outline-none"
              value={formData.farmLocation}
              onChange={handleChange}
              name="farmLocation"
            />
          </div>
          {/* farm lga */}
        </div>

        <div className="flex justify-center">
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className={`w-full md:w-auto px-6 py-3 bg-green-600 text-white rounded-md transition ${
              isLoading ? "opacity-50 cursor-not-allowed" : "hover:bg-green-700"
            }`}
            aria-label="Submit coordinates"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="animate-spin" size={16} /> Submitting...
              </span>
            ) : (
              "Submit Coordinates"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- External GPS Section ---
function ExternalGpsSection({
  externalMode,
  setExternalMode,
  bulkText,
  setBulkText,
  addManualCoord,
  plotBulkCoords,
  closePopup,
}: {
  externalMode: "single" | "bulk" | null;
  setExternalMode: React.Dispatch<
    React.SetStateAction<"single" | "bulk" | null>
  >;
  bulkText: string;
  setBulkText: React.Dispatch<React.SetStateAction<string>>;
  addManualCoord: (lat: number, lng: number) => void;
  plotBulkCoords: () => void;
  closePopup: () => void;
}) {
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");

  const handleAdd = () => {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      alert("Invalid coordinates");
      return;
    }
    addManualCoord(parsedLat, parsedLng);
    setLat("");
    setLng("");
  };
  return (
    <div className="space-y-4">
      <p className="font-medium">Select how to submit coordinates:</p>

      <div className="flex items-center justify-between">
        <span>Enter one at a time</span>
        <Switch
          checked={externalMode === "single"}
          onCheckedChange={() =>
            setExternalMode(externalMode === "single" ? null : "single")
          }
        />
      </div>

      <div className="flex items-center justify-between">
        <span>Paste multiple coordinates</span>
        <Switch
          checked={externalMode === "bulk"}
          onCheckedChange={() =>
            setExternalMode(externalMode === "bulk" ? null : "bulk")
          }
        />
      </div>

      {externalMode && (
        <div className="mt-3 space-y-2 border-t pt-3">
          {externalMode === "single" && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm text-gray-600">
                Enter Latitude & Longitude
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-1/2 border p-2 rounded-md"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-1/2 border p-2 rounded-md"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2 mt-2">
                <Button
                  onClick={handleAdd}
                  className="w-full sm:flex-1"
                  aria-label="Add coordinate"
                >
                  Add coordinate
                </Button>
                <Button
                  variant="secondary"
                  onClick={closePopup}
                  className="w-full sm:w-auto"
                  aria-label="Done entering coordinates"
                >
                  Done
                </Button>
              </div>
            </div>
            // <ManualSingleInput
            // coords={coords}
            // onRemove={(index) =>
            //   setCoords((prev) => prev.filter((_, i) => i !== index))}
            // onAdd={addManualCoord} />
          )}
          {externalMode === "bulk" && (
            <div className="space-y-2">
              <textarea
                className="border p-2 rounded w-full"
                rows={5}
                placeholder="Paste bulk coordinates"
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={plotBulkCoords}
                  className="w-full sm:flex-1 px-4 py-3"
                >
                  Plot Coordinates
                </Button>
                <Button
                  variant="secondary"
                  onClick={closePopup}
                  className="w-full sm:w-auto px-4 py-3"
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export default AddFarmPlot;
