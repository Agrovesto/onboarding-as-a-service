import { useJsApiLoader } from "@react-google-maps/api";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

type Location = {
  landmark: string;
  latitude: number;
  longitude: number;
};

interface LocationSearchBoxProps {
  onSelectLocation: (Location: Location) => void;
}

const LocationSearchBox: React.FC<LocationSearchBoxProps> = ({
  onSelectLocation,
}) => {
  const [autocomplete, setAutocomplete] =
    useState<google.maps.places.Autocomplete | null>(null);
  const [searchInput, setSearchInput] = useState("");

  // Load Google Maps JavaScript API
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: "YOUR_API_KEY", // Replace with your API key
    libraries: ["places"],
  });

  // Initialize Autocomplete
  useEffect(() => {
    if (isLoaded && !autocomplete) {
      const input = document.querySelector("#search-box") as HTMLInputElement;
      const autocompleteInstance = new window.google.maps.places.Autocomplete(
        input
      );
      autocompleteInstance.setFields(["geometry", "formatted_address", "name"]);
      setAutocomplete(autocompleteInstance);

      // Listen for place selection
      autocompleteInstance.addListener("place_changed", () => {
        const place = autocompleteInstance.getPlace();
        if (place.geometry && place.geometry.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          const landmark = place.formatted_address || "";

          // Pass the selected location data to the parent component
          onSelectLocation({ landmark, latitude: lat, longitude: lng });
        } else {
          toast.error("No location details available for the selected place", {
            duration: 7000,
          });
        }
      });
    }
  }, [isLoaded, autocomplete, onSelectLocation]);

  return (
    <input
      id="search-box"
      onChange={(e) => setSearchInput(e.target.value)}
      placeholder="Search for a location"
      style={{ width: "100%", padding: "8px" }}
      type="text"
      value={searchInput}
    />
  );
};

export default LocationSearchBox;
