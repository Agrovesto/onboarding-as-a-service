 
import { saveAs } from 'file-saver';
import { Download, ChevronRight, MapPin } from 'lucide-react';
import moment from 'moment';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';

import { File_Icon } from '@/assets/images';
import { API } from '@/config';
import { getFarmerProfile, getFarmDetails, getFarmerFarm } from '@/services/agent';
import { FarmDetailsDto, FarmLandDocument, FarmListItem } from '@/services/agent/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

const ViewFarmDetails = () => {
  const { farmerId, farmId } = useParams<{ farmerId: string; farmId: string }>();
  const businessCode = useSelector(selectBusinessCode);
  const [farm, setFarm] = useState<FarmDetailsDto | null>(null);
  const [farmerName, setFarmerName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  const getDownloadFilename = useCallback((doc: FarmLandDocument, url: string): string => {
    const base = doc.documentName ?? doc.documentTitle ?? (doc as { fileName?: string }).fileName ?? 'document';
    const sanitized = base.replace(/[/\\?*:|"]/g, '-').trim() || 'document';
    try {
      const { pathname } = new URL(url, 'http://dummy');
      const ext = pathname.includes('.') ? pathname.slice(pathname.lastIndexOf('.')) : '.pdf';
      return sanitized.endsWith(ext) ? sanitized : `${sanitized}${ext}`;
    } catch {
      return sanitized.endsWith('.pdf') ? sanitized : `${sanitized}.pdf`;
    }
  }, []);

  const downloadOneDocument = useCallback(
    async (doc: FarmLandDocument) => {
      const url = doc.documentUrl?.trim();
      if (!url) {
        toast.error('Download not available');
        return;
      }
      const docId = doc.documentUrl ?? doc.documentName ?? '';
      setDownloadingDocId(docId);
      try {
        const isAbsolute = url.startsWith('http://') || url.startsWith('https://');
        let blob: Blob;
        if (isAbsolute) {
          const res = await fetch(url, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(res.statusText || 'Download failed');
          blob = await res.blob();
        } else {
          const res = await API.get<Blob>(url, { responseType: 'blob' });
          blob = res.data;
        }
        const filename = getDownloadFilename(doc, url);
         
        saveAs(blob, filename);
      } catch (_err) {
        toast.error('Failed to download document');
      } finally {
        setDownloadingDocId(null);
      }
    },
    [getDownloadFilename]
  );

  const downloadAllDocuments = useCallback(
    async (docList: FarmLandDocument[]) => {
      const withUrl = docList.filter((d) => d.documentUrl?.trim());
      if (withUrl.length === 0) {
        toast.error('No documents available to download');
        return;
      }
      const skipped = docList.length - withUrl.length;
      if (skipped > 0) {
        toast(`${skipped} document(s) skipped (no link)`);
      }
      setIsDownloadingAll(true);
      try {
        for (const doc of withUrl) {
          await downloadOneDocument(doc);
          await new Promise((r) => setTimeout(r, 300));
        }
      } finally {
        setIsDownloadingAll(false);
      }
    },
    [downloadOneDocument]
  );

  const formatDate = useCallback((dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    return moment(dateString).format('DD MMM YYYY');
  }, []);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  useEffect(() => {
    const load = async () => {
      if (!farmerId || !farmId || !businessCode) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const [profileRes, detailsRes] = await Promise.all([
          getFarmerProfile({ userId: farmerId }).catch(() => null),
          getFarmDetails({ businessCode, farmId }).catch(() => null),
        ]);

        if (profileRes?.personalInformation.name) {
          setFarmerName(profileRes.personalInformation.name);
        }

        const detailsData = detailsRes?.data ?? detailsRes;
        if (detailsData && typeof detailsData === 'object' && (detailsData as FarmDetailsDto).farmId) {
          setFarm(detailsData as FarmDetailsDto);
          setIsLoading(false);
          return;
        }

        const listRes = await getFarmerFarm({ businessCode, farmerId });
        const list = Array.isArray(listRes.data) ? listRes.data : (listRes.data as { data?: FarmListItem[] }).data ?? [];
        const found = list.find((f: FarmListItem) => (f.farmId ?? f.id ?? '') === farmId);
        if (found) {
          setFarm({
            farmId: found.farmId ?? found.id ?? farmId,
            dateAdded: found.dateAdded,
            mappingStatus: found.mappingStatus,
            currentMeasurement: found.landSize != null ? `${found.landSize} hectares` : undefined,
            landDocuments: found.documentStatus ? [{ status: found.documentStatus }] : undefined,
          } as FarmDetailsDto);
        } else {
          setFarm(null);
        }
      } catch (error) {
        console.error('Error loading farm details:', error);
        toast.error('Failed to load farm details');
        setFarm(null);
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [farmerId, farmId, businessCode]);

  if (isLoading) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-4">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#059669]" />
          </div>
        </div>
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="w-full p-4">
        <div className="bg-white border border-[#e4e4e6] rounded-[16px] p-6">
          <div className="text-center py-12 text-[#686868] text-[13px]">Farm not found</div>
          <div className="flex justify-center">
            <Link to="/agent/farmers" className="text-[#059669] text-[14px] font-medium hover:underline">
              Back to Farmers
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const displayFarmId = farm.farmId ?? farmId ?? 'N/A';

  return (
    <div className="w-full p-4 lg:mb-0 mb-20">
      {/* Breadcrumb */}
      <div className="mb-6 border-b border-[#e4e4e6] pb-4">
        <div className="flex items-center gap-2 text-[16px] flex-wrap">
          <Link to="/agent/farmers" className="text-[#686868] hover:text-[#059669]">
            Farmers
          </Link>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <Link to={`/agent/farmers/view-farmer/${farmerId}/${farmId}`} className="text-[#686868] hover:text-[#059669]">
            {farmerName || 'Farmer'}
          </Link>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <span className="text-[#686868]">Farms</span>
          <ChevronRight className="w-4 h-4 text-[#686868]" />
          <span className="text-[#059669] font-medium">Farm ID: {displayFarmId}</span>
        </div>
        <p className="text-[#686868] text-[13px] mt-2">
          View farm information, documents, mapping status, and measurement records.
        </p>
      </div>

      {/* Farm header card */}
       <div className="bg-[#FEFEFE]  border border-[#e4e4e6] rounded-[16px] p-6 relative mb-6">
        <div className="flex flex-col  items-start gap-4">
          <div className="flex items-center gap-6">
              {/* Profile Picture */}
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
                


            
            </div>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between lg:w-[410.32px] w-full gap-4">
             
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Date Added</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">{formatDate(farm.dateAdded)}</p>
              </div>
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Added by</p>
                <p className="text-[#1e1e1e] text-[13px] font-medium">{farm.addedBy ?? 'N/A'}</p>
              </div>
              <div className="flex items-start gap-[7px] flex-col">
                <p className="text-[#686868] text-[13px]">Status</p>
                <div className={`${farm.mappingStatus === 'Started' ? 'bg-[#d1fae5] text-[#059669]' : 'bg-[#fee2e2] text-[#dc2626]'} px-3 py-1 rounded-full text-[13px] font-medium`}>
                  {farm.mappingStatus === 'Started' ? 'Started' : 'Not Started'}
                </div>
              </div>
            </div>
        </div>
      </div>

      {/* Farmer Information card */}
      <div className="bg-white border border-[#e4e4e6] rounded-[16px] mb-6">
        <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
          <h2 className="text-[#989898] text-[13px] font-medium">Farmer Information</h2>
          <Link
            to={`/agent/farmers/view-farmer/${farmerId}`}
            className="px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
          >
            View profile
          </Link>
        </div>
        <div className="p-6">
          <div className="flex items-start gap-4 flex-col">
            <div className="flex items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-[#E9F1FC] flex items-center justify-center text-[#2672DC] text-[18px] font-medium">
              {getInitials((farm.farmerName ?? farmerName) || 'U')}
            </div>
            <div>
                <p className="text-[#686868] text-[16px] mb-1">Farmer ID</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.farmerId ?? farmerId ?? 'N/A'}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 flex-1">
            
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Name</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{(farm.farmerName ?? farmerName) || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">State</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.farmerState ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">LGA</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.farmerLga ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[#686868] text-[16px] mb-1">Ward</p>
                <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.farmerWard ?? 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Land Documents card */}
      <div className="bg-[#FEFEFE] border border-[#e4e4e6] rounded-[16px] mb-6">
        <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
          <h2 className="text-[#989898] text-[13px] font-medium">Land Documents</h2>
          <button
            type="button"
            disabled={isDownloadingAll}
            onClick={() => void downloadAllDocuments(farm.documents ?? farm.landDocuments ?? [])}
            className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
        <div className="p-6">
          {(() => {
            const docList = farm.documents ?? farm.landDocuments ?? [];
            if (docList.length === 0) {
              return <p className="text-[#686868] text-[16px]">No documents uploaded</p>;
            }
            const docTypeDisplayName = (type?: string) => {
              if (!type) return 'Document';
              if (type === 'LandDocument') return 'Land Document';
              if (type === 'LandOwnerShip' || type === 'LandLease') return 'Ownership or Leasing Document';
              return type.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
            };
            const groups = docList.reduce<Record<string, typeof docList>>((acc, doc) => {
              const key = doc.documentType ?? 'Document';
              if (!(key in acc)) acc[key] = [];
              acc[key].push(doc);
              return acc;
            }, {});
            const order = ['LandDocument', 'LandOwnerShip', 'LandLease'];
            const sortedKeys = Object.keys(groups).sort((a, b) => {
              const ai = order.indexOf(a);
              const bi = order.indexOf(b);
              if (ai !== -1 && bi !== -1) return ai - bi;
              if (ai !== -1) return -1;
              if (bi !== -1) return 1;
              return a.localeCompare(b);
            });
            return (
              <div className="space-y-6">
                {sortedKeys.map((key) => (
                  <div key={key}>
                    <h3 className="text-[#1e1e1e] text-[16px] font-semibold mb-3">{docTypeDisplayName(key)}</h3>
                    <div className="space-y-4">
                      {groups[key].map((doc, i) => {
                        const docName = doc.documentName ?? doc.documentTitle ?? 'Document';
                        const docKey = doc.documentUrl ?? doc.documentName ?? `doc-${key}-${i}`;
                        const hasUrl = Boolean(doc.documentUrl?.trim());
                        const isThisDownloading = downloadingDocId === docKey;
                        return (
                          <div key={docKey}>
                            <p className="text-[#686868] text-[16px] mb-1">File</p>
                            <div className="flex flex-wrap items-start gap-6 border-b border-[#efeff3] pb-4 last:border-0 last:pb-0">
                              <div className="">
                                <div className="flex items-center gap-3 border border-[#efeff3] p-2 rounded-lg w-fit">
                                  <img src={File_Icon} alt="file" className="w-5 h-5" />
                                  <div className="min-w-0">
                                    <p className="text-[#1e1e1e] text-[14px] font-medium truncate max-w-[220px]" title={docName}>
                                      {docName}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              <div>
                                <p className="text-[#686868] text-[16px] mb-1">Uploaded on</p>
                                <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(doc.uploadedOn)}</p>
                              </div>
                              <div>
                                <p className="text-[#686868] text-[16px] mb-1">Status</p>
                                <span className={`inline-block ${doc.status === 'Verified' ? 'text-[#059669] bg-[#d1fae5]' : 'text-[#dc2626] bg-[#fee2e2]'} rounded-full px-2 py-1 text-xs font-medium`}>
                                  {doc.status ?? 'N/A'}
                                </span>
                              </div>
                              <div className="ml-auto">
                                <button
                                  type="button"
                                  disabled={!hasUrl || isThisDownloading}
                                  onClick={() => (hasUrl ? void downloadOneDocument(doc) : toast.error('Download not available'))}
                                  className="flex items-center gap-2 px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3] disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                  {isThisDownloading ? (
                                    <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-[#059669]" />
                                  ) : (
                                    <Download className="w-4 h-4" />
                                  )}
                                  Download
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Geo Coordinates card */}
      <div className="bg-white border border-[#e4e4e6] rounded-[16px] mb-6">
        <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
          <h2 className="text-[#989898] text-[13px] font-medium">Geo Coordinates</h2>
          <button
            type="button"
            className="px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
          >
            View
          </button>
        </div>
        <div className="p-6">
          <div className="flex flex-col items-start gap-6">
            <div className="flex flex-row gap-2">
            <div className="border border-[#EFEFF3] rounded-[12px] px-[12px] py-[10px] w-[167.5px]">
              <p className="text-[#686868] text-[16px] mb-1">Latitude</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.latitude ?? farm.coordinates?.[0]?.latitude ?? 'N/A'}</p>
            </div>
            <div className="border border-[#EFEFF3] rounded-[12px] px-[12px] py-[10px] w-[167.5px]">
              <p className="text-[#686868] text-[16px] mb-1">Longitude</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.longitude ?? farm.coordinates?.[0]?.longitude ?? 'N/A'}</p>
            </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Captured on</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(farm.capturedOn)}</p>
            </div>
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Captured by</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.capturedBy ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Accuracy</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.accuracy ?? 'N/A'}</p>
            </div>
            </div>
          </div>
        </div>
      </div>

      {/* Land Measurement card */}
      <div className="bg-white border border-[#e4e4e6] rounded-[16px]">
        <div className="flex items-center justify-between rounded-t-[16px] bg-[#f8f8f8] px-4 py-3 border-b border-[#e4e4e6]">
          <h2 className="text-[#989898] text-[13px] font-medium">Land Measurement</h2>
          <button
            type="button"
            className="px-[16px] py-[10px] bg-white border border-[#e4e4e6] rounded-[16px] text-[#686868] text-[13px] font-medium hover:bg-[#f1f1f3]"
          >
            View
          </button>
        </div>
        <div className="p-6">
          <div className="mb-4">
            <p className="text-[#686868] text-[16px] mb-1">Current Measurement</p>
            <p className="text-[#1e1e1e] text-[20px] font-bold">{farm.currentMeasurement ?? (farm.measurementDetails?.measuredArea != null ? `${farm.measurementDetails.measuredArea} hectares` : undefined) ?? 'N/A'}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-6">
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Measurement Mode</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.measurementMode ?? farm.measurementDetails?.measurementMode ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Distance Covered</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{farm.distanceCovered ?? (farm.measurementDetails?.distanceCovered != null ? String(farm.measurementDetails.distanceCovered) : undefined) ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[#686868] text-[16px] mb-1">Measurement Date</p>
              <p className="text-[#1e1e1e] text-[14px] font-medium">{formatDate(farm.measurementDate ?? farm.measurementDetails?.measurementDate)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewFarmDetails;
