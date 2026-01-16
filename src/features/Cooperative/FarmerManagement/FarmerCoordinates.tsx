/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/react-in-jsx-scope */
import { agentManagementApis } from "@/services/agent";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, ArrowLeft, ChevronDown, Search } from "lucide-react";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import toast from "react-hot-toast";
import { UpdateFarmerLocation } from "@/services/agent/type";
import {
  GoogleMap,
  Marker,
  Polygon,
  useJsApiLoader,
} from "@react-google-maps/api";

import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
  WardResponse,
  Wards,
} from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";

type Coords = {
  lat: number;
  lng: number;
};
const FarmerCoordinates = () => {
  const { farmerId } = useParams();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);

  // business code
  const businessCode = useSelector(selectBusinessCode);
  const GoogleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const [coordinates, setCoordinates] = useState<any[]>([]);
  const [points, setPoints] = useState<Coords[]>([]);
  const [center, setCenter] = useState<Coords | null>(null);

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

  const { isLoaded } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: GoogleMapsApiKey,
  });
  const [formData, setFormData] = useState<UpdateFarmerLocation>({
    farmerId: Number(farmerId),
    latitude1: 0,
    longitude1: 0,
    latitude2: 0,
    longitude2: 0,
    latitude3: 0,
    longitude3: 0,
    latitude4: 0,
    longitude4: 0,
    farmLocation: "",
    farmState: "",
    farmLga: "",
    farmWard: "",
  });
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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        console.error(error);
        toast.error("Error fetching initial location");
      },
      { enableHighAccuracy: true }
    );
  }, []);

  const MIN_DISTANCE_METERS = 1; // Accept very small real-world movements

  const calculateDistance = (point1: Coords, point2: Coords): number => {
    const R = 6371e3; // Earth radius in meters
    const toRadians = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRadians(point2.lat - point1.lat);
    const dLng = toRadians(point2.lng - point1.lng);
    const lat1 = toRadians(point1.lat);
    const lat2 = toRadians(point2.lat);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  const capturePoint = () => {
    if (points.length >= 4) {
      toast.error(
        "You’ve already captured 4 points. You can reset to recapture."
      );
      return;
    }

    toast.success("Getting current location...");

    setIsLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newPoint: Coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        if (points.length > 0) {
          const lastPoint = points[points.length - 1];
          const distance = calculateDistance(lastPoint, newPoint);

          if (distance < MIN_DISTANCE_METERS) {
            toast.error(
              "This point is too close to the last one. Move a few more steps."
            );
            setIsLoading(false);
            return;
          }
        }

        setPoints((prevPoints) => [...prevPoints, newPoint]);

        const pointNumber = points.length + 1;
        toast.success(
          `Point ${pointNumber} captured! Move to the next corner.`
        );

        setIsLoading(false);
      },
      (error) => {
        console.error(error);
        toast.error("Failed to get location. Make sure GPS is enabled.");
        setIsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    if (points.length > 0) {
      const lastPoint = points[points.length - 1];
      setCenter(lastPoint); // Automatically re-center map on latest capture
    }
  }, [points]);

  useEffect(() => {
    if (points.length === 4) {
      toast.success("All 4 points captured. You may now submit!");
    }
  }, [points]);

  const sendToServer = async () => {
    if (points.length !== 4) {
      alert("Please capture 4 points before submitting.");
      return;
    }

    const body = {
      farmerId: Number(farmerId),
      latitude1: points[0].lat,
      longitude1: points[0].lng,
      latitude2: points[1].lat,
      longitude2: points[1].lng,
      latitude3: points[2].lat,
      longitude3: points[2].lng,
      latitude4: points[3].lat,
      longitude4: points[3].lng,
      farmLocation: formData.farmLocation,
      farmState: formData.farmState,
      farmLga: formData.farmLga,
      farmWard: formData.farmWard,
    };

    try {
      console.log("form", body);
      const response = await agentManagementApis.updateFarmerLocation(
        { businessCode },
        body
      );
      console.log("response", response);
      if (response.succeeded) {
        console.log(coordinates);
        toast.success("Farmland coordinates saved successfully!");
        setCoordinates([]);
        resetFormData();
        setIsLoading(false);
      } else {
        toast.error("Failed to save coordinates.");
        setIsLoading(false);
      }
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");

      setIsLoading(false);
      resetFormData();
    }
  };

  if (!isLoaded || !center) return <div>Loading map...</div>;

  const resetFormData = () => {
    setFormData({
      ...formData,
      farmLocation: "",
      farmState: "",
      farmLga: "",
      farmWard: "",
    });
  };

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-2">
      <div className="flex bg-white rounded-lg p-4 gap-2 flex-col">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex justify-between items-center border-b pb-4 mb-4">
          <h2 className="lg:text-2xl font-semibold text-[24px]">
            Farmland Coordinates
          </h2>
        </div>
        {/* 🔧 Capture Info */}
        <div className="pt-4">
          <h2 className="text-lg font-bold">Farmland Boundary Capture</h2>
          <p className="text-gray-700">
            Walk to each corner of the farmland and click &quot;Capture
            Point&quot; when standing at each point.
          </p>
          <p className="font-semibold">Captured Points: {points.length}/4</p>
          {points.length < 4 && (
            <p className="text-blue-600 font-semibold">
              Move to point {points.length + 1} and capture!
            </p>
          )}
        </div>
        {/* 🔧 Map */}
        <div className="w-full h-[400px]">
          <GoogleMap
            mapContainerStyle={{ width: "100%", height: "100%" }}
            center={center}
            zoom={18}
            options={{
              disableDefaultUI: false,
              draggable: points.length >= 4,
              scrollwheel: points.length >= 4,
              zoomControl: true,
            }}
          >
            {points.map((point, index) => (
              <Marker
                key={`marker-${index}`}
                position={point}
                label={{
                  text: `${index + 1}`,
                  color: "white",
                  fontWeight: "bold",
                }}
                animation={window.google.maps.Animation.DROP}
              />
            ))}

            {points.length === 4 && (
              <Polygon
                path={[...points, points[0]]} // Close the polygon
                options={{
                  fillColor: "#00FF00",
                  fillOpacity: 0.3,
                  strokeColor: "#008000",
                  strokeOpacity: 0.8,
                  strokeWeight: 2,
                }}
              />
            )}
          </GoogleMap>
        </div>

        {/* 🔧 Button Controls Below Map */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
          <button
            onClick={capturePoint}
            disabled={points.length >= 4 || isLoading}
            className={`px-6 py-2 bg-blue-600 text-white rounded-md transition ${
              isLoading || points.length >= 4
                ? "opacity-50 cursor-not-allowed"
                : ""
            }`}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="animate-spin" size={16} /> Capturing...
              </span>
            ) : (
              `Capture point ${points.length + 1}`
            )}
          </button>

          <button
            onClick={() => {
              setPoints([]);
              toast.success("All captured points cleared. You can start over.");
            }}
            disabled={isLoading || points.length === 0}
            className={`px-6 py-2 bg-red-600 text-white rounded-md transition ${
              isLoading || points.length === 0
                ? "opacity-50 cursor-not-allowed"
                : ""
            }`}
          >
            Reset Points
          </button>
        </div>

        {/* 🔧 Point List (Optional for reference) */}
        {points.length === 4 && (
          <div className="mt-4 flex flex-col gap-1 text-sm text-gray-700">
            <p className="text-green-600 font-semibold">
              All 4 points captured!
            </p>
            {points.map((p, i) => (
              <p key={i}>
                Point {i + 1}: ({p.lat}, {p.lng})
              </p>
            ))}
          </div>
        )}

        <form className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* farm state */}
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
                  value={selectedState?.state ? selectedState.state : ""}
                  className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                    stateSearchTerm ? "text-gray-800" : "text-gray-500"
                  }`}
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
                        setFormData((prev) => ({ ...prev, state: st.state }));
                        setIsStateDropdownOpen(false);
                        setStateSearchTerm("");
                      }}
                    >
                      {st.state}
                    </div>
                  ))}
                  {filteredStates.length === 0 && (
                    <div className="px-4 py-2 text-gray-500">
                      No state found
                    </div>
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
                        setFormData((prev) => ({ ...prev, city: lga.name }));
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
                        setFormData((prev) => ({ ...prev, ward: wd.name }));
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

            <div>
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

          {/* Farm Points */}

          <div className="mt-6 text-center">
            <button
              onClick={sendToServer}
              disabled={points.length !== 4 || isLoading}
              className={`px-6 py-2 bg-green-600 text-white rounded-md transition ${
                isLoading || points.length !== 4
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="animate-spin" size={16} /> Submitting...
                </span>
              ) : (
                "Submit Coordinates"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FarmerCoordinates;
