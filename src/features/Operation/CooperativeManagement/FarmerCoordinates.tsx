/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/react-in-jsx-scope */
import { agentManagementApis } from "@/services/agent";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import toast from "react-hot-toast";
import { UpdateFarmerLocation } from "@/services/agent/type";
import { GoogleMap, LoadScript, Marker, Polygon } from "@react-google-maps/api";
import { Button } from "@/components/ui/button";
import { useParams } from "react-router-dom";
const FarmerCoordinates = () => {
  const { farmerId } = useParams();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);

  // business code
  const businessCode = useSelector(selectBusinessCode);
  const GoogleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const containerStyle = {
    width: "100%",
    height: "500px",
  };

  const [coordinates, setCoordinates] = useState<any[]>([]);
  const [center, setCenter] = useState({ lat: 9.082, lng: 8.6753 });
  const [loading, setLoading] = useState(false);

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
    farmWard:""
  });

  const captureCurrentLocation = useCallback(() => {
    if (coordinates.length >= 4) {
      toast.error("You have already selected 4 points.");
      return;
    }

    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCoordinates((prev: any) => [...prev, newPoint]);
        setCenter(newPoint);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching location:", error);
        setLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error("Permission denied. Please allow location access.");
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error("Location unavailable. Try again later.");
            break;
          case error.TIMEOUT:
            toast.error("Location request timed out. Try again.");
            break;
          default:
            toast.error("Failed to get your location. Please enable GPS.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [coordinates]);

  const handleMapClick = (event: any) => {
    if (coordinates.length >= 4) {
      alert("You have already selected 4 points.");
      return;
    }

    const newPoint = {
      lat: event.latLng.lat(),
      lng: event.latLng.lng(),
    };

    setCoordinates((prev) => [...prev, newPoint]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetFormData = () => {
    setFormData({
      ...formData,
      farmLocation: "",
      farmState: "",
      farmLga: "",
    });
  };
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    if (coordinates.length !== 4) {
      toast.error("Please capture exactly 4 boundary points.");
      setIsLoading(false);
      return;
    }

    const payload = {
      farmerId: Number(farmerId),
      latitude1: coordinates[0].lat,
      longitude1: coordinates[0].lng,
      latitude2: coordinates[1].lat,
      longitude2: coordinates[1].lng,
      latitude3: coordinates[2].lat,
      longitude3: coordinates[2].lng,
      latitude4: coordinates[3].lat,
      longitude4: coordinates[3].lng,
      farmLocation: formData.farmLocation,
      farmState: formData.farmState,
      farmLga: formData.farmLga,
      farmWard: formData.farmWard
    };

    try {
      const response = await agentManagementApis.updateFarmerLocation(
        { businessCode },
        payload
      );

      if (response.succeeded) {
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

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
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

        <div className="flex flex-col gap-4">
          <LoadScript googleMapsApiKey={GoogleMapsApiKey}>
            <div>
              <h2 className="text-lg font-bold">Farmland Boundary Capture</h2>
              <p className="text-gray-700">
                Walk to each corner of the farmland and click &quot;Capture
                Current Location&quot; when standing at each point.
              </p>
              <p className="font-semibold">
                Captured Points: {coordinates.length}/4
              </p>
              {coordinates.length < 4 && (
                <p className="text-blue-600 font-semibold">
                  Move to point {coordinates.length + 1} and capture!
                </p>
              )}
            </div>
            <GoogleMap
              mapContainerStyle={containerStyle}
              center={center}
              zoom={18}
              onClick={handleMapClick}
            >
              {coordinates.map((point, index) => (
                <Marker
                  key={index}
                  position={point}
                  label={(index + 1).toString()}
                />
              ))}
              {coordinates.length === 4 && (
                <Polygon
                  paths={coordinates}
                  options={{
                    fillColor: "#00FF00",
                    fillOpacity: 0.3,
                    strokeColor: "#00FF00",
                    strokeOpacity: 0.8,
                    strokeWeight: 2,
                  }}
                />
              )}
            </GoogleMap>
            <div className="mt-4">
              <Button
                onClick={captureCurrentLocation}
                disabled={coordinates.length >= 4 || loading}
              >
                {loading
                  ? "Capturing..."
                  : `Capture Current Location (${coordinates.length}/4)`}
              </Button>

              <Button onClick={() => setCoordinates([])} className="ml-2">
                Reset
              </Button>
            </div>
          </LoadScript>
        </div>
        {coordinates.length >= 4 && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="text-green-600 font-semibold">
              All 4 points captured!
            </p>

            <p className="text-gray-700">
              {coordinates.map((point, index) => (
                <p key={index}>
                  {point.lat}, {point.lng}
                </p>
              ))}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* farm state */}

            <div>
              <label className="font-medium">Farm State</label>
              <input
                type="text"
                placeholder="Enter your farm state"
                className="w-full p-2 border rounded-lg border-green-500 focus:border-green-500 focus:ring-green-500 focus:ring-2 outline-none"
                value={formData.farmState}
                onChange={handleChange}
                name="farmState"
              />
            </div>

            {/* farm lga */}

            <div>
              <label className="font-medium">Farm LGA</label>
              <input
                type="text"
                placeholder="Enter your farm lga"
                className="w-full p-2 border rounded-lg border-green-500 focus:border-green-500 focus:ring-green-500 focus:ring-2 outline-none"
                value={formData.farmLga}
                onChange={handleChange}
                name="farmLga"
              />
            </div>
          </div>

          {/* Farm Points */}

          <div className="mt-6 text-center">
            <button
              type="submit"
              disabled={coordinates.length !== 4}
              className="px-6 py-3 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="animate-spin" size={16} />
                  Submitting...
                </span>
              ) : (
                "Submit"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FarmerCoordinates;
