/* eslint-disable react/react-in-jsx-scope */
import farmerApis from "@/services/admin/farmers/farmerApis";
import { GoogleMap, LoadScript, Marker, Polygon } from "@react-google-maps/api";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { FarmPlotDetails } from "@/services/admin/farmers/types";
import { ArrowLeft, Pin } from "lucide-react";
import moment from "moment";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const containerStyle = {
  width: "100%",
  height: "500px",
};
const FarmDetail = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const farmerId = searchParams.get("farmerId");
  const [paths, setPaths] = useState<{ lat: number; lng: number }[]>([]);
  const [farmDetail, setFarmDetails] = useState<FarmPlotDetails[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [center, setCenter] = useState({ lat: 9.082, lng: 8.6753 });
  const [mapType, setMapType] = useState("satellite");
  const [area, setArea] = useState(0);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);

  useEffect(() => {
    getFarmDetails();
  }, []);

  const getFarmDetails = async () => {
    const response = await farmerApis.getFarmDetails(farmerId);
    setFarmDetails(response.data);
    const farm = response.data[0];
    const newPaths = [
      { lat: farm.latitude1, lng: farm.longitude1 },
      { lat: farm.latitude2, lng: farm.longitude2 },
      { lat: farm.latitude3, lng: farm.longitude3 },
      { lat: farm.latitude4, lng: farm.longitude4 },
    ];

    setPaths(newPaths);
    setCenter(newPaths[0]);
    calculateArea(newPaths);
    setIsLoading(false);
  };

  const calculateArea = (coordinates: any) => {
    if (coordinates.length < 4) return;
    const toRad = (value: number) => (value * Math.PI) / 180;
    let area = 0;
    for (let i = 0; i < coordinates.length; i++) {
      const j = (i + 1) % coordinates.length;
      const xi = toRad(coordinates[i].lng);
      const yi = toRad(coordinates[i].lat);
      const xj = toRad(coordinates[j].lng);
      const yj = toRad(coordinates[j].lat);
      area += xi * yj - xj * yi;
    }
    area = Math.abs((area * 6378137 * 6378137) / 2);
    setArea(parseFloat(area.toFixed(2)));
  };

  const paginatedDetails = farmDetail?.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  //total pages
  const totalPages = Math.ceil(farmDetail?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      {" "}
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY}>
        <div>
          <Button
            onClick={() =>
              setMapType(mapType === "satellite" ? "roadmap" : "satellite")
            }
            className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
          >
            Toggle Map View
          </Button>
          <p>Total Area: {area} m²</p>
        </div>
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={center}
          zoom={18}
          mapTypeId={mapType}
        >
          {paths.length > 0 && (
            <>
              <Polygon
                paths={paths}
                options={{ fillColor: "#00FF00", fillOpacity: 0.4 }}
              />
              {paths.map((point, index) => (
                <Marker
                  key={index}
                  position={point}
                  label={(index + 1).toString()}
                />
              ))}
            </>
          )}
        </GoogleMap>
        <Button
          onClick={getFarmDetails}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          Reload Map
        </Button>
      </LoadScript>
      {/* Farmers table*/}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
          <h2 className="text-lg font-semibold">History</h2>
        </div>
        <div className="space-y-2">
          {/* agents */}
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: pageSize }).map((_, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
                ></div>
              ))}
            </div>
          ) : paginatedDetails.length > 0 ? (
            paginatedDetails.map((item: FarmPlotDetails, index: number) => (
              <div
                key={index}
                className="relative flex items-center p-4 bg-green-50 rounded-lg border border-green-200 shadow-sm lg:flex-row flex-col gap-4"
              >
                <Pin
                  size={30}
                  className="mr-2 text-green-700 bg-green-100 rounded-full p-2"
                />
                <div className="flex-1 flex flex-col gap-2 lg:w-full items-start">
                  <p className="text-[#222222] text-[14px] font-medium">
                    <span className="font-semibold">Cordinate Taken By:</span>{" "}
                    {item.coordinateTakenBy}
                  </p>
                  <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">LGA:</span>{" "}
                      {item?.farmLga}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">State:</span>{" "}
                      {item.farmState}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Location:</span>{" "}
                      {item.farmLocation}
                    </p>
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Taken On:</span>{" "}
                      {moment(item.createdOn).format("DD/MM/YYYY | hh:mm A")}
                    </p>
                  </div>
                  <div className="flex items-start lg:items-center gap-6 lg:flex-row flex-col">
                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Coordinate 1:</span> (
                      {item.longitude1}, {item?.latitude1})
                    </p>

                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Coordinate 2:</span> (
                      {item.longitude2}, {item.latitude2})
                    </p>

                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Coordinate 3:</span> (
                      {item.longitude3},{item?.latitude3})
                    </p>

                    <p className="text-[#222222] text-[14px]">
                      <span className="font-semibold">Coordinate 4:</span> (
                      {item.longitude4}, {item.latitude4})
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="flex justify-center items-center h-screen">
              <div className="text-2xl font-semibold">No history found</div>
            </div>
          )}
        </div>

        {/* pagination */}
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={pageNumber === 1}
                onClick={() => handlePageChange(pageNumber - 1)}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink onClick={() => handlePageChange(pageNumber)}>
                {pageNumber} of {totalPages}
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                disabled={pageNumber === totalPages}
                onClick={() => handlePageChange(pageNumber + 1)}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
};

export default FarmDetail;
