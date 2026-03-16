import { GoogleMap, useJsApiLoader, Polygon, Marker } from '@react-google-maps/api';
import { ChevronRight, MapPin } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import { FarmDetailsDto } from '@/services/agent/type';

const mapContainerStyle = { width: '100%', height: '100%', minHeight: '320px' };
const defaultCenter = { lat: 9.082, lng: 8.675 };
const defaultZoom = 14;

interface LocationState {
  farmerUserId?: string;
  farmerId?: string;
}

interface FarmLandMeasurementPageProps {
  basePath: string;
  loadFarmDetails: (params: { farmId: string }) => Promise<FarmDetailsDto | null>;
  /** When set, used for "Farmers" / list link instead of `${basePath}/farmers` */
  farmsListPath?: string;
  /** When set, used for "Farm Details" link; receives farmId */
  getFarmDetailsPath?: (farmId: string) => string;
}

const FarmLandMeasurementPage = ({
  basePath,
  loadFarmDetails,
  farmsListPath,
  getFarmDetailsPath,
}: FarmLandMeasurementPageProps) => {
  const { farmId } = useParams<{ farmId: string }>();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const [farm, setFarm] = useState<FarmDetailsDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const googleMapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  const { isLoaded: isMapLoaded } = useJsApiLoader({
    googleMapsApiKey: googleMapsApiKey ?? '',
    id: 'farm-land-measurement-map',
  });

  const formatDate = useCallback((dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('DD MMM YYYY');
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!farmId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const data = await loadFarmDetails({ farmId }).catch(() => null);
        if (data && typeof data === 'object' && 'farmId' in data && data.farmId) {
          setFarm(data);
        } else {
          setFarm(null);
        }
      } catch {
        setFarm(null);
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [farmId, loadFarmDetails]);

  const lat = useMemo(() => {
    const raw = farm?.latitude ?? farm?.coordinates?.[0]?.latitude;
    if (raw == null || raw === '') return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }, [farm?.latitude, farm?.coordinates]);

  const lng = useMemo(() => {
    const raw = farm?.longitude ?? farm?.coordinates?.[0]?.longitude;
    if (raw == null || raw === '') return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }, [farm?.longitude, farm?.coordinates]);

  const mapCenter = useMemo(() => {
    if (lat != null && lng != null) return { lat, lng };
    return defaultCenter;
  }, [lat, lng]);

  const polygonPath = useMemo(() => {
    const coords = farm?.coordinates;
    if (!coords || coords.length < 3) return null;
    const sorted = [...coords].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const path = sorted
      .map((c) => {
        const la = c.latitude != null ? Number(c.latitude) : NaN;
        const ln = c.longitude != null ? Number(c.longitude) : NaN;
        return Number.isNaN(la) || Number.isNaN(ln) ? null : { lat: la, lng: ln };
      })
      .filter((p): p is { lat: number; lng: number } => p != null);
    return path.length >= 3 ? path : null;
  }, [farm?.coordinates]);

  const measuredArea = farm?.currentMeasurement ?? (farm?.measurementDetails?.measuredArea != null ? `${farm.measurementDetails.measuredArea} hectares` : undefined) ?? 'N/A';
  const measurementMode = farm?.measurementMode ?? farm?.measurementDetails?.measurementMode ?? 'N/A';
  const distanceCovered = farm?.distanceCovered ?? (farm?.measurementDetails?.distanceCovered != null ? String(farm.measurementDetails.distanceCovered) : undefined) ?? 'N/A';

  const farmDetailsLink = useMemo(() => {
    if (getFarmDetailsPath) return getFarmDetailsPath(farmId ?? '');
    if (state?.farmerUserId && state.farmerId) {
      return `${basePath}/farmers/view-farmer/${state.farmerUserId}/farm/${farmId}/farmerId/${state.farmerId}`;
    }
    return `${basePath}/farmers/farm/${farmId}`;
  }, [basePath, state?.farmerUserId, state?.farmerId, farmId, getFarmDetailsPath]);

  const googleMapsUrl = useMemo(() => {
    if (lat != null && lng != null) return `https://www.google.com/maps?q=${lat},${lng}`;
    return null;
  }, [lat, lng]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <p className="text-center text-[#686868] text-[13px]">Farm not found</p>
          <div className="flex justify-center mt-4">
            <Link to={farmsListPath ?? `${basePath}/farmers`} className="text-[#059669] text-[14px] font-medium hover:underline">
              Back to Farmers
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const displayFarmId = farm.farmId ?? farmId ?? 'N/A';
  const isMapped = (farm.mappingStatus ?? '').toLowerCase() === 'started' || (farm.mappingStatus ?? '').toLowerCase() === 'mapped';

  return (
    <div className="w-full p-4 lg:mb-0 mb-20">
      {/* Breadcrumb */}
      <div className="mb-4 border-b border-[#e4e4e6] pb-4">
        <div className="flex items-center gap-2 text-[16px] flex-wrap">
          <Link to={farmsListPath ?? `${basePath}/farmers`} className="text-[#686868] hover:text-[#059669]">
            Farmers
          </Link>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <span className="text-[#686868]">Farms</span>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <Link to={farmDetailsLink} className="text-[#686868] hover:text-[#059669]">
            Farm Details
          </Link>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <span className="text-[#059669] font-medium">Land Measurement</span>
        </div>
        <p className="text-[#686868] text-[13px] mt-2">
          View the farm&apos;s exact location, boundary, and measurement on the map.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left column: Farm info + Geo coordinates */}
        <div className="flex-1 space-y-6">
          {/* Farm information card */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
              <h2 className="text-[#989898] text-[13px] font-medium">Farm Information</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <div className=" h-[52px] w-[52px] rounded-full bg-[#EFEFF3] flex items-center justify-center border-2 border-white">
                  <MapPin className="w-6 h-6 text-[#686868]" />

                </div>

                <div className="flex flex-col items-start gap-2">
                  <h1 className="text-[#989898] text-[13px] font-medium">FM-{displayFarmId}</h1>
                  <p className="text-[#1E1E1E] text-[16px] font-medium">
                    {displayFarmId}
                  </p>

                </div>
              </div>
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Farmer</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.farmerName ?? 'N/A'}</p>
              </div>
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Added by</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.addedBy ?? 'N/A'}</p>
              </div>
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Mapping Status</p>
                <span className={`inline-block px-3 py-1 rounded-full text-[13px] font-medium ${isMapped ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#E9E9E9] text-[#6A6A6A]'}`}>
                  {farm.mappingStatus ?? 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Geo coordinates card */}
          <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
            <div className="rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
              <h2 className="text-[#989898] text-[13px] font-medium">Geo Coordinates</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap gap-4">
                <div className="border border-[#EFEFF3] rounded-[12px] px-4 py-3 min-w-[140px]">
                  <p className="text-[#686868] text-[13px] mb-1">Latitude</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.latitude ?? farm.coordinates?.[0]?.latitude ?? 'N/A'}</p>
                </div>
                <div className="border border-[#EFEFF3] rounded-[12px] px-4 py-3 min-w-[140px]">
                  <p className="text-[#686868] text-[13px] mb-1">Longitude</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.longitude ?? farm.coordinates?.[0]?.longitude ?? 'N/A'}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 justify-between">
                  <p className="text-[#686868] text-[13px] mb-1">Captured on</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(farm.capturedOn)}</p>
                </div>
                <div className="flex items-center gap-2 justify-between">
                  <p className="text-[#686868] text-[13px] mb-1">Captured by</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.capturedBy ?? 'N/A'}</p>
                </div>
                <div className="flex items-center gap-2 justify-between">
                  <p className="text-[#686868] text-[13px] mb-1">Accuracy</p>
                  <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.accuracy ?? 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Map + measurement summary */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6 flex-1 min-h-[320px]">
            {/* <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-full bg-[#f1f1f3] flex items-center justify-center">
                <MapPin className="w-4 h-4 text-[#686868]" />
              </div>
              <span className="text-[#686868] text-[13px] font-medium">Farm Map</span>
            </div> */}
            {googleMapsApiKey && isMapLoaded ? (
              <div className="rounded-[12px] overflow-hidden border border-[#e4e4e6]" style={mapContainerStyle}>
                <GoogleMap mapContainerStyle={mapContainerStyle} center={mapCenter} zoom={defaultZoom}>
                  {polygonPath && (
                    <Polygon
                      paths={polygonPath}
                      options={{
                        strokeColor: '#059669',
                        strokeWeight: 2,
                        fillColor: '#059669',
                        fillOpacity: 0.2,
                      }}
                    />
                  )}
                  {!polygonPath && lat != null && lng != null && <Marker position={{ lat, lng }} />}
                </GoogleMap>
              </div>
            ) : (
              <div className="rounded-[12px] border border-[#e4e4e6] bg-[#f8f8f8] flex items-center justify-center min-h-[320px] text-[#686868] text-[14px]">
                {googleMapsApiKey ? 'Loading map...' : 'Map unavailable – configure VITE_GOOGLE_MAPS_API_KEY in environment.'}
              </div>
            )}
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Measured Area</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{measuredArea}</p>
              </div>
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Measurement Mode</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{measurementMode}</p>
              </div>
              <div className="flex items-center gap-2 justify-between">
                <p className="text-[#686868] text-[13px] mb-1">Distance Covered</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{distanceCovered}</p>
              </div>
            </div>
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-4 px-4 py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
              >
                View Google Map
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmLandMeasurementPage;
