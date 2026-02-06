/* eslint-disable @typescript-eslint/no-explicit-any */
import { Search, ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import { API } from "@/config";
import {
  Farmers,
  FarmPlotDetails,
  FarmResponse,
} from "@/services/admin/farmers/types";
import { ApiResponse } from "@/services/admin/warehouses/types";
import { agentManagementApis } from "@/services/agent";
import type { Farmers as AgentFarmersType } from "@/services/agent/type";
import { FieldDefinition } from "@/services/shared/mandetype";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const AgentMandETracker = () => {
  const navigate = useNavigate();
  const { subId } = useParams();
  const { typeId } = useParams();
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Farmer search
  const [search, setSearch] = useState("");

  const [pageSize] = useState(5);
  const [pageNumber] = useState(1);
  const [farmers, setFarmers] = useState<Farmers[]>([]);
  const [farmerOptions, setFarmerOptions] = useState<Farmers[]>([]);

  const [selectedFarmer, setSelectedFarmer] = useState<Farmers | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [farmPlots, setFarmPlots] = useState<FarmPlotDetails[]>([]);
  const [selectedPlot, setSelectedPlot] = useState<FarmPlotDetails | null>(
    null
  );

  const businessCode = useSelector(selectBusinessCode);
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    API.get<ApiResponse<FieldDefinition[]>>(
      `/api/m-and-e-activity-types/${subId}/fields`
    ).then((r) => setFields(r.data.data));
  }, [subId]);

  const getFarmersByAgent = async () => {
    setSearchLoading(true);
    console.log(searchLoading);
    const response = await agentManagementApis.farmersByAgent({
      pageSize,
      startDate: "",
      endDate: "",
      state: "",
      mappingStatus: "",
      cooperativeStatus: "",
      userId: "", 
      businessCode: businessCode,
      pageNumber,
    });

    // Map agent Farmers type to admin Farmers type
    const mappedFarmers: Farmers[] = (response.data || []).map(
      (agentFarmer: AgentFarmersType) => ({
        belongToBusinessCode: businessCode || "",
        name: agentFarmer.fullName,
        location: agentFarmer.state || "",
        state: agentFarmer.state,
        lga: agentFarmer.lga,
        phoneNumber: "", // Not available in agent type
        email: null,
        userId: agentFarmer.farmerUserId,
        id: parseInt(agentFarmer.farmerUserId) || 0,
        onBoardedOn: agentFarmer.dateAdded,
        gender: "",
        cooperativeName: agentFarmer.cooperativeStatus || "",
        belongToCooperativeId: 0,
        farmerImage: "",
        Bvn: undefined,
        isNinVerified: false,
        nin: undefined,
        organizationCode: undefined,
      })
    );

    setFarmers(mappedFarmers);
    setFarmerOptions(mappedFarmers);
    setSearchLoading(false);
  };

  useEffect(() => {
    getFarmersByAgent();
  }, []);

  // Filter locally when search changes
  useEffect(() => {
    if (!search) {
      setFarmerOptions(farmers);
    } else {
      setFarmerOptions(
        farmers.filter(
          (f) =>
            f.name.toLowerCase().includes(search.toLowerCase()) ||
            f.phoneNumber.toLowerCase().includes(search.toLowerCase())
        )
      );
    }
  }, [search, farmers]);

  useEffect(() => {
    if (!selectedFarmer) return;
    API.get<FarmResponse>(
      `/api/farm/activities/plot-details?farmerId=${selectedFarmer.id}`
    )
      .then((r) => setFarmPlots(r.data.data))
      .catch(() => setFarmPlots([]));
  }, [selectedFarmer]);

  const canSubmit = useMemo(
    () => !!selectedFarmer && fields.length > 0,
    [selectedFarmer, fields]
  );

  const handleChange = (fieldId: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmer) return alert("Select a farmer first");
    setSaving(true);
    let imageUrl = "";

    if (imageFile) {
      const imageFormData = new FormData();
      imageFormData.append("file", imageFile);

      const imageRes = await API.post(
        "/api/lov/supporting-image",
        imageFormData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      imageUrl = imageRes.data.imageUrl;
    }
    const params = {
      businessCode,
    };
    try {
      const fieldData: Record<string, any> = {};
      fields.forEach((f) => {
        fieldData[f.key.toString()] = formData[f.key] || "";
      });

      if (formData["notes"]) {
        fieldData["notes"] = formData["notes"];
      }

      const payload = {
        farmerUserId: selectedFarmer.userId,
        farmPlotId: selectedPlot?.id || 0,

        subActivityId: Number(subId),
        activityTypeId: Number(typeId),
        fieldData,
        notes: formData["notes"] || "",
        belongToBusinessCode: businessCode,
        attachmentUrl: imageUrl,
        activityDate: new Date().toISOString(),
      };
      console.log("payload", payload);
      await API.post(
        `/api/m-and-e-activity-types/log?businessCode=${params.businessCode}`,
        payload
      );
      toast.success("Activity logged successfully");
      navigate("/agent/m-and-e");
    } catch {
      toast.error("Failed to log activity");
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="flex justify-center lg:justify-between items-center mb-6 lg:flex-row flex-col gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Monitoring and Evaluation
        </h1>

        <div className="relative w-full lg:w-96">
          {/* <input
            type="text"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Crop, Location, Market Day or Unit(e.g.bag)"
            className="w-full p-2 pl-10 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
          /> */}
          <Search className="absolute top-2 left-3 text-gray-500" size={20} />
        </div>
      </div>

      <div className="p-4 max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Log Sub-Activity</h1>

        {/* Farmer selector */}
        <div className="relative" ref={containerRef}>
          <label className="block font-medium mb-2">Select Farmer</label>
          <input
            className="border rounded w-full px-3 py-2"
            placeholder="Type to search or select..."
            value={selectedFarmer ? selectedFarmer.name : search}
            onChange={(e) => {
              setSelectedFarmer(null); // reset if typing
              setSearch(e.target.value);
            }}
            onFocus={() => setIsOpen(true)} // open dropdown when focused
          />

          {isOpen && farmerOptions.length > 0 && !selectedFarmer && (
            <div className="absolute z-20 mt-1 w-full bg-white border rounded shadow max-h-64 overflow-auto">
              {farmerOptions.map((f) => (
                <div
                  key={f.id}
                  onClick={() => {
                    setSelectedFarmer(f);
                    setSearch(f.name);
                    setIsOpen(false); // close dropdown
                  }}
                  className={`px-3 py-2 cursor-pointer hover:bg-green-50 ${
                    selectedFarmer === f.id ? "bg-green-100" : ""
                  }`}
                >
                  <div className="font-medium">{f.name}</div>
                  <div className="text-xs text-gray-500">{f.phoneNumber}</div>
                </div>
              ))}
            </div>
          )}

          {selectedFarmer && (
            <p className="text-sm text-green-700 mt-1">
              Selected: {selectedFarmer.name}{" "}
              {selectedFarmer.phoneNumber
                ? `(${selectedFarmer.phoneNumber})`
                : ""}
            </p>
          )}
        </div>

        {/* Farm plot selector */}
        {selectedFarmer && (
          <div>
            <label className="block font-medium mb-2">Select Farm Plot</label>
            <select
              className="border rounded w-full px-3 py-2"
              value={selectedPlot?.id || ""}
              onChange={(e) => {
                const plot = farmPlots.find(
                  (p) => p.id === Number(e.target.value)
                );
                setSelectedPlot(plot || null);
              }}
            >
              <option value="">-- Select Plot --</option>
              {farmPlots.map((plot) => (
                <option key={plot.id} value={plot.id}>
                  size: ({plot.areaInHectare}Ha - Location:{plot.farmLocation}-
                  {plot.farmLga})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Dynamic form */}
        <form onSubmit={onSubmit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.id} className="flex flex-col">
              <label className="font-medium mb-1">{f.label}</label>

              {/* Text */}
              {f.fieldType === "text" && (
                <input
                  type="text"
                  className="border rounded px-3 py-2"
                  required={f.isRequired}
                  value={formData[f.key] || ""}
                  onChange={(e) =>
                    handleChange(f.key.toString(), e.target.value)
                  }
                />
              )}

              {/* Number */}
              {f.fieldType === "number" && (
                <input
                  type="number"
                  className="border rounded px-3 py-2"
                  required={f.isRequired}
                  value={formData[f.key] || ""}
                  onChange={(e) =>
                    handleChange(f.key.toString(), e.target.value)
                  }
                />
              )}

              {/* Date */}
              {f.fieldType === "date" && (
                <input
                  type="date"
                  className="border rounded px-3 py-2"
                  required={f.isRequired}
                  value={formData[f.key] || ""}
                  onChange={(e) =>
                    handleChange(f.key.toString(), e.target.value)
                  }
                />
              )}

              {/* Select */}
              {f.fieldType === "select" && (
                <select
                  className="border rounded px-3 py-2"
                  required={f.isRequired}
                  value={formData[f.key] || ""}
                  onChange={(e) =>
                    handleChange(f.key.toString(), e.target.value)
                  }
                >
                  <option value="">-- Select an option --</option>
                  {f.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {/* Checkbox */}
              {f.fieldType === "checkbox" && (
                <div className="flex flex-col gap-2">
                  {f.options?.map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={(formData[f.key] || "")
                          .split(",")
                          .includes(opt)}
                        onChange={(e) => {
                          const current = (formData[f.key] || "")
                            .split(",")
                            .filter(Boolean);
                          const newValues = e.target.checked
                            ? [...current, opt]
                            : current.filter((v) => v !== opt);
                          handleChange(f.id.toString(), newValues.join(","));
                        }}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
          {/* ✅ Static Notes Field */}
          <div className="flex flex-col gap-2">
            <label htmlFor="notes" className="text-sm font-medium">
              Additional Note
            </label>
            <input
              type="text"
              id="notes"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter recommendation to be considered by the business"
              value={formData["notes"] || ""}
              onChange={(e) => handleChange("notes", e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="image" className="text-sm font-medium">
              Snap Image
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            />

            {previewUrl && (
              <div className="mt-2">
                <p className="text-sm text-gray-500">Image Preview:</p>
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full max-w-sm rounded-lg shadow-md border"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!canSubmit || saving}
            className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AgentMandETracker;
