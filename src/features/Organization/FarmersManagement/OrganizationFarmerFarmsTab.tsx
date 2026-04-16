import { GoogleMap, Marker, Polygon, useJsApiLoader } from '@react-google-maps/api';
import { Eye, MapPin } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { farmerApis } from '@/services/farmer';
import type { FarmListItem, FarmerFarmDetailsResponse } from '@/services/farmer/type';
import { getOrganizationFarmerFarms } from '@/services/organization';

const formatDate = (dateString: string | undefined): string => {
  if (!dateString) return 'N/A';
  return moment(dateString).format('D MMM, YYYY');
};

const getFarmRows = (payload: unknown): FarmListItem[] => {
  if (!payload || typeof payload !== 'object') return [];
  const typed = payload as {
    data?: unknown;
  };

  if (Array.isArray(typed.data)) {
    return typed.data as FarmListItem[];
  }

  if (
    typed.data &&
    typeof typed.data === 'object' &&
    Array.isArray((typed.data as { farms?: unknown[] }).farms)
  ) {
    return (typed.data as { farms: FarmListItem[] }).farms;
  }

  return [];
};

interface OrganizationFarmerFarmsTabProps {
  farmerUserId: string;
  businessCode: string | null;
}

const mapContainerStyle = { width: '100%', height: '100%', minHeight: '320px' };
const defaultCenter = { lat: 9.082, lng: 8.675 };
const defaultZoom = 15;

const OrganizationFarmerFarmsTab = ({
  farmerUserId,
  businessCode,
}: OrganizationFarmerFarmsTabProps) => {
  const [rows, setRows] = useState<FarmListItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const [_selectedFarmRow, setSelectedFarmRow] = useState<FarmListItem | null>(null);
  const [detailData, setDetailData] = useState<FarmerFarmDetailsResponse['data'] | null>(null);
  const googleMapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  const { isLoaded: isMapLoaded } = useJsApiLoader({
    googleMapsApiKey: googleMapsApiKey ?? '',
    id: 'organization-farmer-farm-details-map',
  });


  // load farms
  const loadFarms = useCallback(async (): Promise<void> => {
    if (!businessCode || !farmerUserId) {
      setRows([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await getOrganizationFarmerFarms({
        businessCode,
        farmerUserId,
      });

      if (!response.succeeded) {
        setRows([]);
        setError(response.message || 'Unable to load farms.');
      } else {
        const farms = getFarmRows(response);
        setRows(farms);
      }
    } catch (err) {
      console.error('getOrganizationFarmerFarms failed', err);
      setRows([]);
      setError('Unable to load farms.');
    } finally {
      setIsLoading(false);
    }
  }, [businessCode, farmerUserId]);

  // load farms on mount
  useEffect(() => {
    void loadFarms();
  }, [loadFarms]);

  const openFarmDetail = useCallback(
    async (farm: FarmListItem): Promise<void> => {
      if (!businessCode) return;
      const farmId = String(farm.farmId);
      setSelectedFarmId(farmId);
      setSelectedFarmRow(farm);
      setDetailLoading(true);
      setDetailData(null);
      try {
        const response = await farmerApis.farmerFarmDetails({
          businessCode,
          farmId,
        });
        if (!response.succeeded) {
          return;
        }

        setDetailData(response.data.data);
      } catch (err) {
        console.error('farmerFarmDetails failed', err);
        setSelectedFarmId(null);
        setSelectedFarmRow(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [businessCode],
  );

  const isDetailsView = selectedFarmId != null;

  const isMapped = useMemo((): boolean => {
    const status = (detailData?.mappingStatus ?? '').toLowerCase();
    return status.includes('mapped') || status.includes('started');
  }, [detailData?.mappingStatus]);

  const measurementDetails = detailData?.measurementDetails;

  // sorted coordinates
  const sortedCoordinates = useMemo(() => {
    const coordinates = detailData?.coordinates ?? [];
    return [...coordinates].sort((first, second) => first.order - second.order);
  }, [detailData?.coordinates]);

  // polygon path
  const polygonPath = useMemo(() => {
    if (sortedCoordinates.length < 3) return null;
    const path = sortedCoordinates
      .map((coordinate) => ({ lat: Number(coordinate.latitude), lng: Number(coordinate.longitude) }))
      .filter((coordinate) => !Number.isNaN(coordinate.lat) && !Number.isNaN(coordinate.lng));
    return path.length >= 3 ? path : null;
  }, [sortedCoordinates]);

  // map center
  const mapCenter = useMemo(() => {
    if (polygonPath && polygonPath.length > 0) return polygonPath[0];
    const latitude = detailData?.measurementDetails.pinnedLatitude;
    const longitude = detailData?.measurementDetails.pinnedLongitude;
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      return { lat: latitude, lng: longitude };
    }
    return defaultCenter;
  }, [detailData?.measurementDetails.pinnedLatitude, detailData?.measurementDetails.pinnedLongitude, polygonPath]);


  // google maps url
  const googleMapsUrl = useMemo((): string | null => {
    if (!detailData) return null;
    return `https://www.google.com/maps?q=${mapCenter.lat},${mapCenter.lng}`;
  }, [detailData, mapCenter.lat, mapCenter.lng]);

  // latitude display
  const latitudeDisplay = useMemo((): number | string => {
    if (measurementDetails) return measurementDetails.pinnedLatitude;
    if (sortedCoordinates.length > 0) return sortedCoordinates[0].latitude;
    return 'N/A';
  }, [measurementDetails, sortedCoordinates]);

  // longitude display
  const longitudeDisplay = useMemo((): number | string => {
    if (measurementDetails) return measurementDetails.pinnedLongitude;
    if (sortedCoordinates.length > 0) return sortedCoordinates[0].longitude;
    return 'N/A';
  }, [measurementDetails, sortedCoordinates]);

  if (!businessCode) {
    return (
      <div className="mb-8  p-6">
        <p className="text-center text-[13px] text-[#686868]">
          Farms requires a business code. Select an organization context and try again.
        </p>
      </div>
    );
  }

  return (
    <>
      {!isDetailsView && (
        <div className="mb-8 p-4">
          <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
            <table className="min-w-full">
              <thead className="bg-[#fafafa]">
                <tr>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Farm ID</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Land Size (ha)</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Documents</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date Added</th>
                  <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeff3]">
                {isLoading && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                      Loading farms...
                    </td>
                  </tr>
                )}
                {!isLoading && error && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={7}>
                      {error}
                    </td>
                  </tr>
                )}
                {!isLoading && !error && rows.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={7}>
                      No farms found.
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  !error &&
                  rows.map((farm, index) => (
                    <tr key={`${farm.farmId}`} className="hover:bg-[#fcfcfc]">
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{index + 1}</td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{farm.farmId}</td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{farm.landSize}</td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                        {farm.documentStatus ?? 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-[13px]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f8f8f8] px-2 py-1 text-[#686868]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                          {farm.mappingStatus ?? 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">
                        {formatDate(farm.dateAdded)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void openFarmDetail(farm)}
                          className="inline-flex items-center gap-2 rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] hover:bg-[#f8f8f8]"
                        >
                          <Eye className="h-4 w-4" />
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isDetailsView && (
        <div className="p-4">
          <div className="mb-4  flex items-center justify-between border-b border-[#e4e4e6] pb-4">
            <div className="flex items-center gap-2 text-[14px]">
              <span className="text-[#686868]">Farmers</span>
              <span className="text-[#686868]">&gt;</span>
              <span className="text-[#686868]">Farms</span>
              <span className="text-[#686868]">&gt;</span>
              <span className="font-medium text-[#059669]">Farms details</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedFarmId(null);
                setSelectedFarmRow(null);
                setDetailData(null);
              }}
              className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] hover:bg-[#f8f8f8]"
            >
              Back to farms
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.7fr]">
            <div className="space-y-4">
              <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFEFF3]">
                    <MapPin className="h-5 w-5 text-[#686868]" />
                  </div>
                  <div>
                    <p className="text-[13px] text-[#989898]">Farm ID</p>
                    <p className="text-[22px] font-semibold text-[#1e1e1e]">
                      {detailData ? detailData.farmId : selectedFarmId}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Farmer</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">{farmerUserId}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Added by</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">{detailData?.addedBy ?? 'N/A'}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Mapping Status</p>
                    <span
                      className={`rounded-full px-3 py-1 text-[12px] font-medium ${isMapped ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#f1f1f1] text-[#686868]'
                        }`}
                    >
                      {detailData?.mappingStatus ?? 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-4">
                <p className="mb-3 text-[13px] font-medium text-[#989898]">Geo Coordinates</p>
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div className="rounded-[10px] border border-[#EFEFF3] p-3">
                    <p className="text-[12px] text-[#686868]">Latitude</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {latitudeDisplay}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#EFEFF3] p-3">
                    <p className="text-[12px] text-[#686868]">Longitude</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {longitudeDisplay}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Captured on</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">{formatDate(detailData?.capturedOn)}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Captured by</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">{detailData?.capturedBy ?? 'N/A'}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[#686868]">Accuracy</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {measurementDetails?.mappingAccuracy ?? detailData?.accuracy ?? 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-20 lg:mb-0 rounded-[16px] border border-[#e4e4e6] bg-white p-4">
              {detailLoading ? (
                <p className="py-8 text-center text-[13px] text-[#686868]">Loading farm details...</p>
              ) : (
                <>
                  {googleMapsApiKey && isMapLoaded ? (
                    <div className="mb-4 h-[320px] overflow-hidden rounded-[12px] border border-[#efeff3]">
                      <GoogleMap mapContainerStyle={mapContainerStyle} center={mapCenter} zoom={defaultZoom}>
                        {polygonPath && (
                          <Polygon
                            paths={polygonPath}
                            options={{
                              strokeColor: '#059669',
                              strokeWeight: 2,
                              fillColor: '#059669',
                              fillOpacity: 0.18,
                            }}
                          />
                        )}
                        {!polygonPath && (
                          <Marker position={mapCenter} />
                        )}
                      </GoogleMap>
                    </div>
                  ) : (
                    <div className="mb-4 flex h-[320px] items-center justify-center rounded-[12px] border border-[#efeff3] bg-[#f8f8f8] text-[13px] text-[#686868]">
                      {googleMapsApiKey ? 'Loading map...' : 'Map unavailable - configure VITE_GOOGLE_MAPS_API_KEY.'}
                    </div>
                  )}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] text-[#686868]">Measured Area</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {detailData?.measurementDetails
                          ? `${detailData.measurementDetails.measuredArea} ${detailData.measurementDetails.areaUnit === 1 ? 'hectares' : ''
                            }`.trim()
                          : 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] text-[#686868]">Measurement Mode</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {measurementDetails?.measurementMode ?? 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] text-[#686868]">Distance Covered</p>
                      <p className="text-[14px] font-medium text-[#1e1e1e]">
                        {measurementDetails?.distanceCovered ?? 'N/A'}
                      </p>
                    </div>

                  </div>

                  {googleMapsUrl && (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-[16px] border border-[#e4e4e6] px-4 py-[10px] text-[13px] font-medium text-[#686868] hover:bg-[#f1f1f3]"
                    >
                      view google map
                    </a>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default OrganizationFarmerFarmsTab;
