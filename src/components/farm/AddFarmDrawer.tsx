import { ChevronDown, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

import { Add_Farm_Icon } from '@/assets/images';
import Drawer from '@/components/ui/Drawer';
import { Cities, States, Wards } from '@/services/admin/agents/types';
import { addFarm } from '@/services/agent';
import { AddFarmPayload, Farmers, FARM_DOCUMENT_TYPES, type FarmDocumentType } from '@/services/agent/type';
import { farmerApis } from '@/services/farmer';
import { sharedApis } from '@/services/shared';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import { UserType } from '@/utils/functions/Enums';

const ACCEPT = { 'application/pdf': ['.pdf'], 'image/png': ['.png'] } as const;
const MAX_SIZE = 2 * 1024 * 1024;

function DocumentDropzone({
  file,
  onFileSelect,
  disabled,
}: {
  file: File | null;
  onFileSelect: (f: File | null) => void;
  disabled?: boolean;
}) {
  const onDropRejected = useCallback((fileRejections: FileRejection[]) => {
    const err = fileRejections[0]?.errors[0];
    if (err.code === 'file-too-large') toast.error('File must be 2MB or less');
    else if (err.code === 'file-invalid-type') toast.error('Only PDF and PNG are allowed');
    else toast.error('Invalid file');
  }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPT,
    maxSize: MAX_SIZE,
    multiple: false,
    disabled,
    onDropAccepted: (accepted) => onFileSelect(accepted[0] ?? null),
    onDropRejected,
  });
  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-[12px] p-6 text-center cursor-pointer transition-colors ${isDragActive ? 'border-[#059669] bg-[#f0fdf4]' : 'border-[#e4e4e6] bg-white hover:bg-[#fcfcfc]'
        }`}
    >
      <input {...getInputProps()} aria-label="Upload document" />
      {file ? (
        <p className="text-[#1e1e1e] text-[13px] font-medium">{file.name}</p>
      ) : (
        <>
          <FileText className="w-10 h-10 mx-auto mb-2 text-[#686868]" />
          <p className="text-[#059669] text-[13px] font-medium">Upload Document</p>
          <p className="text-[#686868] text-[12px] mt-1">pdf, png • up to 2mb</p>
        </>
      )}
    </div>
  );
}

interface AddFarmDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  farmerId?: string | null;
  businessCode: string;
  onSuccess: () => void;
  farmers?: Farmers[];
  userTypeProp: UserType.FARMER | UserType.AGENT;
}

const AddFarmDrawer = ({ isOpen, onClose, userTypeProp, farmerId: farmerIdProp, businessCode, onSuccess, farmers = [] }: AddFarmDrawerProps) => {
  const bizCode = useSelector(selectBusinessCode) ?? businessCode;

  const showFarmerDropdown = !farmerIdProp

  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [isFarmerDropdownOpen, setIsFarmerDropdownOpen] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [landSize, setLandSize] = useState<string>('');
  const [communityLocation, setCommunityLocation] = useState('');
  // const [pinnedLongitude, setPinnedLongitude] = useState('');
  // const [pinnedLatitude, setPinnedLatitude] = useState('');
  // const [measurementAccuracy, setMeasurementAccuracy] = useState('');
  const [distanceCovered, setDistanceCovered] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [documentEntries, setDocumentEntries] = useState<Array<{ id: number; documentType: FarmDocumentType | ''; file: File | null }>>([
    { id: 0, documentType: '', file: null },
  ]);
  const [documentTypeDropdownIndex, setDocumentTypeDropdownIndex] = useState<number | null>(null);

  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState<States | null>(null);
  const [selectedLga, setSelectedLga] = useState<Cities | null>(null);
  const [selectedWard, setSelectedWard] = useState<Wards | null>(null);
  const [stateSearchTerm, setStateSearchTerm] = useState('');
  const [lgaSearchTerm, setLgaSearchTerm] = useState('');
  const [wardSearchTerm, setWardSearchTerm] = useState('');
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [step, setStep] = useState(1);

  const resetForm = useCallback(() => {
    setSelectedFarmerId(null);
    setFarmName('');
    setLandSize('');
    setCommunityLocation('');
    // setPinnedLongitude('');
    // setPinnedLatitude('');
    // setMeasurementAccuracy('');
    setDistanceCovered('');
    setSelectedState(null);
    setDocumentEntries([{ id: 0, documentType: '', file: null }]);
    setDocumentTypeDropdownIndex(null);
    setSelectedLga(null);
    setSelectedWard(null);
    setStateSearchTerm('');
    setLgaSearchTerm('');
    setWardSearchTerm('');
    setCities([]);
    setWards([]);
    setStep(1);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  useEffect(() => {
    const getStates = async () => {
      if (!bizCode) return;
      try {
        const response = await sharedApis.getStates({ businessCode: bizCode });
        const data = response.data ?? response;
        setStates(Array.isArray(data) ? data : (data as { data?: States[] }).data ?? []);
      } catch (error) {
        console.error('Error fetching states:', error);
      }
    };
    if (isOpen) {
      void getStates();
    }
  }, [isOpen, bizCode]);

  useEffect(() => {
    const getCities = async () => {
      if (selectedState?.stateId && bizCode) {
        try {
          const response = await sharedApis.getCities({
            stateId: Number(selectedState.stateId),
            businessCode: bizCode,
          });
          const data = response.data ?? response;
          setCities(Array.isArray(data) ? data : (data as { data?: Cities[] }).data ?? []);
        } catch (error) {
          console.error('Error fetching cities:', error);
        }
      } else {
        setCities([]);
      }
    };
    void getCities();
  }, [selectedState, bizCode]);

  useEffect(() => {
    const getWards = async () => {
      if (selectedLga?.lgaId && bizCode) {
        try {
          const response = await sharedApis.getWards({
            lgaId: Number(selectedLga.lgaId),
            businessCode: bizCode,
          });
          const data = response.data ?? response;
          setWards(Array.isArray(data) ? data : (data as { data?: Wards[] }).data ?? []);
        } catch (error) {
          console.error('Error fetching wards:', error);
        }
      } else {
        setWards([]);
      }
    };
    void getWards();
  }, [selectedLga]);

  const filteredStates = states.filter((s) =>
    s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );
  const filteredLgas = cities.filter((c) =>
    c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
  );
  const filteredWards = wards.filter((w) =>
    w.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
  );

  const setDocumentEntry = useCallback((index: number, update: Partial<{ documentType: FarmDocumentType | ''; file: File | null }>) => {
    setDocumentEntries((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...update };
      return next;
    });
  }, []);

  const addDocumentEntry = useCallback(() => {
    setDocumentEntries((prev) => [...prev, { id: Date.now(), documentType: '', file: null }]);
  }, []);

  const removeDocumentEntry = useCallback((index: number) => {
    setDocumentEntries((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [{ id: Date.now(), documentType: '', file: null }];
    });
    if (documentTypeDropdownIndex === index) setDocumentTypeDropdownIndex(null);
  }, [documentTypeDropdownIndex]);

  const effectiveFarmerId = farmerIdProp ?? selectedFarmerId;

  const handleNext = () => {
    if (step === 1) {
      if (showFarmerDropdown && !effectiveFarmerId) {
        toast.error('Please select a farmer');
        return;
      }
      if (!farmName.trim()) {
        toast.error('Farm name is required');
        return;
      }
      const areaNum = Number(landSize);
      if (Number.isNaN(areaNum) || areaNum <= 0) {
        toast.error('Please enter a valid land size (ha)');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!selectedState?.state || !selectedLga?.name || !selectedWard?.name) {
        toast.error('Please select State, LGA and Ward');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (showFarmerDropdown && !effectiveFarmerId) {
      toast.error('Please select a farmer');
      return;
    }
    if (!farmName.trim()) {
      toast.error('Farm name is required');
      return;
    }
    if (!selectedState?.state || !selectedLga?.name || !selectedWard?.name) {
      toast.error('Please select State, LGA and Ward');
      return;
    }
    // if (!pinnedLongitude.trim() || !pinnedLatitude.trim()) {
    //   toast.error('Pinned longitude and latitude are required');
    //   return;
    // }
    const areaNum = Number(landSize);
    if (Number.isNaN(areaNum) || areaNum <= 0) {
      toast.error('Please enter a valid land size (ha)');
      return;
    }

    setIsLoading(true);
    try {
      const withFiles = documentEntries.filter((e) => e.documentType && e.file);
      const payload: AddFarmPayload = {
        ownershipType: 'Farmer',
        farmName: farmName.trim(),
        farmSize: areaNum,
        farmLocation: communityLocation.trim() || selectedWard.name,
        farmState: selectedState.state,
        farmLga: selectedLga.name,
        farmWard: selectedWard.name,
        sizeInHectares: areaNum,
        documents: withFiles.map((e) => e.file as File),
        documentTypes: withFiles.map((e) => e.documentType as string),
        sizeInKm: Number(distanceCovered) || 0,
      };

      if (userTypeProp === UserType.FARMER) {
        await farmerApis.farmerAddFarm(
          { businessCode: bizCode, continueDraft: false, farmId: '' },
          payload
        );
      } else {
        await addFarm(
          { businessCode: bizCode, farmerId: effectiveFarmerId ?? '' },
          payload
        );
      }

      toast.success('Farm added successfully');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message ?? 'Failed to add farm');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">Farm details</h2>
        <p className="text-[#686868] text-[13px]">Enter the basic information about the farm.</p>
      </div>
      <div className="space-y-4">
        {showFarmerDropdown && (
          <div className="relative">
            <label className="block text-[13px] text-[#686868] mb-1">Select farmer</label>
            <div
              className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
              onClick={() => { setIsFarmerDropdownOpen(!isFarmerDropdownOpen); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsFarmerDropdownOpen(!isFarmerDropdownOpen); } }}
              role="button"
              tabIndex={0}
              aria-label="Select farmer"
            >
              <span className={`text-[13px] ${selectedFarmerId ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                {selectedFarmerId ? (farmers.find((f) => f.id.toString() === selectedFarmerId)?.fullName ?? selectedFarmerId) : 'Select'}
              </span>
              <ChevronDown className="w-4 h-4 text-[#686868]" />
            </div>
            {isFarmerDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-48 overflow-auto">
                {farmers.length === 0 ? (
                  <div className="px-3 py-2 text-[13px] text-[#686868]">No farmers available</div>
                ) : (
                  farmers.map((farmer) => (
                    <div
                      key={farmer.farmerUserId}
                      className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                      onClick={() => { setSelectedFarmerId(farmer.id.toString()); setIsFarmerDropdownOpen(false); }}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFarmerId(farmer.farmerUserId); setIsFarmerDropdownOpen(false); } }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${farmer.fullName ?? farmer.farmerUserId}`}
                    >
                      <span className="font-medium">{farmer.fullName ?? 'N/A'}</span>
                      <span className="block text-[#686868] text-[12px] mt-0.5">{farmer.farmerUserId}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
        <div>
          <label className="block text-[13px] text-[#686868] mb-1">Farm name</label>
          <input
            type="text"
            value={farmName}
            onChange={(e) => setFarmName(e.target.value)}
            className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            placeholder="Enter farm name"
          />
        </div>
        <div>
          <label className="block text-[13px] text-[#686868] mb-1">Land size (ha)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={landSize}
            onChange={(e) => setLandSize(e.target.value)}
            className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            placeholder="0"
          />
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">Location</h2>
        <p className="text-[#686868] text-[13px]">Select the farm location.</p>
      </div>
      <div className="space-y-4">
        <div className="relative">
          <label className="block text-[13px] text-[#686868] mb-1">State</label>
          <div
            className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
            onClick={() => { setIsStateDropdownOpen(!isStateDropdownOpen); setIsLgaDropdownOpen(false); setIsWardDropdownOpen(false); setIsFarmerDropdownOpen(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsStateDropdownOpen(!isStateDropdownOpen); setIsLgaDropdownOpen(false); setIsWardDropdownOpen(false); setIsFarmerDropdownOpen(false); } }}
            role="button"
            tabIndex={0}
            aria-label="Select state"
          >
            <span className={`text-[13px] ${selectedState ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>{selectedState?.state ?? 'Select'}</span>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </div>
          {isStateDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                <div className="relative">
                  <input type="text" value={stateSearchTerm} onChange={(e) => setStateSearchTerm(e.target.value)} className="w-full px-3 py-2 pl-8 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="Search states..." />
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
                </div>
              </div>
              {filteredStates.map((state) => (
                <div key={state.stateId} className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]" onClick={() => { setSelectedState(state); setSelectedLga(null); setSelectedWard(null); setStateSearchTerm(''); setIsStateDropdownOpen(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedState(state); setSelectedLga(null); setSelectedWard(null); setStateSearchTerm(''); setIsStateDropdownOpen(false); } }} role="button" tabIndex={0} aria-label={`Select ${state.state}`}>{state.state}</div>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <label className="block text-[13px] text-[#686868] mb-1">LGA</label>
          <div
            className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white disabled:opacity-50"
            onClick={() => selectedState && (setIsLgaDropdownOpen(!isLgaDropdownOpen), setIsStateDropdownOpen(false), setIsWardDropdownOpen(false), setIsFarmerDropdownOpen(false))}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && selectedState) { e.preventDefault(); setIsLgaDropdownOpen(!isLgaDropdownOpen); setIsStateDropdownOpen(false); setIsWardDropdownOpen(false); setIsFarmerDropdownOpen(false); } }}
            role="button"
            tabIndex={0}
            aria-label="Select LGA"
            aria-disabled={!selectedState}
          >
            <span className={`text-[13px] ${selectedLga ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>{selectedLga?.name ?? 'Select'}</span>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </div>
          {isLgaDropdownOpen && selectedState && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                <input type="text" value={lgaSearchTerm} onChange={(e) => setLgaSearchTerm(e.target.value)} className="w-full px-3 py-2 pl-8 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="Search LGAs..." />
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
              </div>
              {filteredLgas.map((lga) => (
                <div key={lga.lgaId} className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]" onClick={() => { setSelectedLga(lga); setSelectedWard(null); setLgaSearchTerm(''); setIsLgaDropdownOpen(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedLga(lga); setSelectedWard(null); setLgaSearchTerm(''); setIsLgaDropdownOpen(false); } }} role="button" tabIndex={0} aria-label={`Select ${lga.name}`}>{lga.name}</div>
              ))}
            </div>
          )}
        </div>
        <div className="relative">
          <label className="block text-[13px] text-[#686868] mb-1">Ward</label>
          <div
            className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white disabled:opacity-50"
            onClick={() => selectedLga && (setIsWardDropdownOpen(!isWardDropdownOpen), setIsStateDropdownOpen(false), setIsLgaDropdownOpen(false), setIsFarmerDropdownOpen(false))}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && selectedLga) { e.preventDefault(); setIsWardDropdownOpen(!isWardDropdownOpen); setIsStateDropdownOpen(false); setIsLgaDropdownOpen(false); setIsFarmerDropdownOpen(false); } }}
            role="button"
            tabIndex={0}
            aria-label="Select Ward"
            aria-disabled={!selectedLga}
          >
            <span className={`text-[13px] ${selectedWard ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>{selectedWard?.name ?? 'Select'}</span>
            <ChevronDown className="w-4 h-4 text-[#686868]" />
          </div>
          {isWardDropdownOpen && selectedLga && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-white p-2 border-b border-[#e4e4e6]">
                <input type="text" value={wardSearchTerm} onChange={(e) => setWardSearchTerm(e.target.value)} className="w-full px-3 py-2 pl-8 text-[13px] border border-[#e4e4e6] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="Search wards..." />
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#b9b9b9]" />
              </div>
              {filteredWards.map((ward) => (
                <div key={ward.wardId} className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]" onClick={() => { setSelectedWard(ward); setWardSearchTerm(''); setIsWardDropdownOpen(false); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedWard(ward); setWardSearchTerm(''); setIsWardDropdownOpen(false); } }} role="button" tabIndex={0} aria-label={`Select ${ward.name}`}>{ward.name}</div>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="block text-[13px] text-[#686868] mb-1">Community / Location</label>
          <input type="text" value={communityLocation} onChange={(e) => setCommunityLocation(e.target.value)} className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="Enter community or location" />
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="px-6 py-4">
      <div className="mb-6">
        <h2 className="text-[#1e1e1e] text-[16px] font-semibold mb-2">Farm boundary and documents</h2>
        <p className="text-[#686868] text-[13px]">Enter coordinates and optionally upload documents (pdf, png • up to 2mb).</p>
      </div>
      <div className="space-y-4">
        {/* <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Pinned Longitude</label>
            <input type="text" value={pinnedLongitude} onChange={(e) => setPinnedLongitude(e.target.value)} className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="e.g. 40.730610" />
          </div>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Pinned Latitude</label>
            <input type="text" value={pinnedLatitude} onChange={(e) => setPinnedLatitude(e.target.value)} className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="e.g. -73.935242" />
          </div>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Measurement Accuracy</label>
            <input type="text" value={measurementAccuracy} onChange={(e) => setMeasurementAccuracy(e.target.value)} className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="e.g. High" />
          </div>
          <div>
            <label className="block text-[13px] text-[#686868] mb-1">Distance Covered (km)</label>
            <input type="text" value={distanceCovered} onChange={(e) => setDistanceCovered(e.target.value)} className="w-full px-3 py-2 border border-[#e4e4e6] rounded-[12px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#059669]" placeholder="e.g. 1.24" />
          </div>
        </div> */}
        <div className="border-t border-[#e4e4e6] pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[#1e1e1e] text-[14px] font-medium">Documents (optional)</h3>
            <button
              type="button"
              onClick={addDocumentEntry}
              className="flex items-center gap-1.5 text-[#059669] text-[13px] font-medium hover:text-[#047857]"
              aria-label="Add document"
            >
              <Plus className="w-4 h-4" />
              Add document
            </button>
          </div>
          <div className="space-y-4">
            {documentEntries.map((entry, index) => (
              <div key={entry.id} className="border border-[#e4e4e6] rounded-[12px] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[#1e1e1e] text-[13px] font-semibold">Document {index + 1}</h4>
                  {(entry.documentType || entry.file) && (
                    <button
                      type="button"
                      onClick={() => removeDocumentEntry(index)}
                      className="p-1 rounded-[8px] text-[#686868] hover:text-[#dc2626] hover:bg-[#fef2f2] transition-colors"
                      aria-label="Remove document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="relative">
                  <label className="block text-[13px] text-[#686868] mb-1">Document type</label>
                  <div
                    className="flex items-center justify-between border border-[#e4e4e6] rounded-[12px] px-3 py-2 cursor-pointer bg-white"
                    onClick={() => setDocumentTypeDropdownIndex(documentTypeDropdownIndex === index ? null : index)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDocumentTypeDropdownIndex(documentTypeDropdownIndex === index ? null : index); } }}
                    role="button"
                    tabIndex={0}
                    aria-label="Select document type"
                  >
                    <span className={`text-[13px] ${entry.documentType ? 'text-[#1e1e1e]' : 'text-[#b9b9b9]'}`}>
                      {entry.documentType || 'Select'}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#686868]" />
                  </div>
                  {documentTypeDropdownIndex === index && (
                    <div className="absolute z-10 mt-1 left-0 right-0 bg-white border border-[#e4e4e6] rounded-[12px] shadow-lg">
                      {FARM_DOCUMENT_TYPES.map((type) => (
                        <div
                          key={type}
                          className="px-3 py-2 hover:bg-[#f1f1f3] cursor-pointer text-[13px]"
                          onClick={() => { setDocumentEntry(index, { documentType: type }); setDocumentTypeDropdownIndex(null); }}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDocumentEntry(index, { documentType: type }); setDocumentTypeDropdownIndex(null); } }}
                          role="button"
                          tabIndex={0}
                        >
                          {type}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <DocumentDropzone
                    file={entry.file}
                    onFileSelect={(file) => setDocumentEntry(index, { file })}
                    disabled={isLoading}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Drawer isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col h-full">
        <div className="px-6 pt-4 pb-6 border-b border-[#e4e4e6]">
          <div className="flex items-center justify-center mb-4">
            <img src={Add_Farm_Icon} alt="Add Farm" className="" />
          </div>
          <h1 className="text-[#1e1e1e] text-[20px] font-bold text-center mb-2">Add New Farm</h1>
          <p className="text-[#686868] text-[13px] text-center">Enter farm details for this farmer.</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="bg-[#fcfcfc]">
            <div className="px-6 pt-4">
              <span className="px-[12px] py-[6px] bg-[#ffffff] text-[#686868] text-[13px] border border-[#E5E5E5] rounded-full">
                Step {step} of 3
              </span>
            </div>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#e4e4e6] flex items-center justify-between gap-4 bg-[#ffffff]">
          <button
            type="button"
            onClick={step === 1 ? onClose : () => setStep(step - 1)}
            className="px-4 py-2 w-full justify-center border border-[#e4e4e6] rounded-[12px] text-[#686868] text-[14px] font-medium hover:bg-[#f1f1f3] transition-colors"
            disabled={isLoading}
          >
            {step === 1 ? 'Cancel' : 'Go back'}
          </button>
          <button
            type="button"
            onClick={step < 3 ? handleNext : () => void handleSubmit()}
            disabled={isLoading}
            className="px-4 py-2 w-full justify-center bg-[#059669] rounded-[12px] text-white text-[14px] font-medium hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading...
              </>
            )}
            {!isLoading && step === 3 && 'Add farm'}
            {!isLoading && step !== 3 && 'Continue'}
          </button>
        </div>
      </div>
    </Drawer>
  );
};

export default AddFarmDrawer;
