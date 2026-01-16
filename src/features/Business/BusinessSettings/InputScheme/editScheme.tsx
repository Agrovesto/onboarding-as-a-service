import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
interface SchemeFormData {
  schemeName: string;
  description: string;
  commodity: string;
  beneficiaryType: string;
  totalArea: number;
  totalValue: number;
  fundingSource: string;
  season: string;
  warehouseId: number;
  inputFinancingConfigurationId: number;
  isActive: boolean;
  unitValuePerHectare: number;
  repaymentStartDate: string;
  repaymentEndDate: string;
  subscriptionOpenDate: string;
  subscriptionCloseDate: string;
  configurationCode: string;
}

export default function EditScheme() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [formData, setFormData] = useState<SchemeFormData>({
    schemeName: "",
    description: "",
    commodity: "",
    beneficiaryType: "",
    totalArea: 0,
    totalValue: 0,
    fundingSource: "",
    season: "",
    warehouseId: 0,
    inputFinancingConfigurationId: 0,
    isActive: true,
    unitValuePerHectare: 0,
    repaymentStartDate: "",
    repaymentEndDate: "",
    subscriptionOpenDate: "",
    subscriptionCloseDate: "",
    configurationCode: "",
  });
const [errors, setErrors] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchScheme = async () => {
      try {
        const params = {
        businessCode,
        id: id
      };
        const response = await settingsApis.getInputScheme(params);

        const scheme = response.data;
        setFormData({
          schemeName: scheme.schemeName,
          description: scheme.description,
          commodity: scheme.commodity,
          beneficiaryType: scheme.beneficiaryType,
          totalArea: scheme.totalArea,
          totalValue: scheme.totalValue,
          fundingSource: scheme.fundingSource,
          season: scheme.season,
          warehouseId: scheme.warehouseId,
          inputFinancingConfigurationId: scheme.inputFinancingConfigurationId,
          isActive: scheme.isActive,
          unitValuePerHectare: scheme.unitValuePerHectare,
          repaymentStartDate: scheme.repaymentStartDate?.split("T")[0],
          repaymentEndDate: scheme.repaymentEndDate?.split("T")[0],
          subscriptionOpenDate: scheme.subscriptionOpenDate?.split("T")[0],
          subscriptionCloseDate: scheme.subscriptionCloseDate?.split("T")[0],
          configurationCode: scheme.configurationCode,
        });
      } catch (error) {
        console.error(error);
        toast.error("Failed to load scheme details");
      } finally {
        setLoading(false);
      }
    };

    fetchScheme();
  }, [id]);

  const handleChange = (key: keyof SchemeFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };
const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.schemeName.trim()) newErrors.schemeName = "Scheme name is required.";
    if (!formData.commodity.trim()) newErrors.commodity = "Commodity is required.";
    if (!formData.beneficiaryType) newErrors.beneficiaryType = "Select a beneficiary type.";
    if (formData.totalArea <= 0) newErrors.totalArea = "Total area must be greater than zero.";
    if (formData.totalValue <= 0) newErrors.totalValue = "Total value must be greater than zero.";

    if (formData.subscriptionOpenDate && formData.subscriptionCloseDate) {
      if (new Date(formData.subscriptionOpenDate) > new Date(formData.subscriptionCloseDate)) {
        newErrors.subscriptionCloseDate = "Close date must be after open date.";
      }
    }

    if (formData.repaymentStartDate && formData.repaymentEndDate) {
      if (new Date(formData.repaymentStartDate) > new Date(formData.repaymentEndDate)) {
        newErrors.repaymentEndDate = "Repayment end must be after start.";
      }
    }

    // repayment cannot start before subscription closes
    if (
      formData.subscriptionCloseDate &&
      formData.repaymentStartDate &&
      new Date(formData.repaymentStartDate) < new Date(formData.subscriptionCloseDate)
    ) {
      newErrors.repaymentStartDate =
        "Repayment start cannot be before subscription close date.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fix the highlighted errors.");
      return;
    }
    setSaving(true);
    try {
      await settingsApis.updateInputScheme(id!, formData);
      toast.success("Scheme updated successfully");
      navigate("/admin/input-financing/schemes");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update scheme");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-center mt-4">Loading scheme...</p>;
  }

  return (
    <div className="max-w-3xl mx-auto p-4 bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4">Edit Input Financing Scheme</h2>
      <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto max-h-[80vh]">
        {[
          { key: "schemeName", label: "Scheme Name", type: "text" },
          { key: "commodity", label: "Commodity", type: "text" },
          { key: "season", label: "Season", type: "text" },
          { key: "fundingSource", label: "Funding Source", type: "text" },
        ].map(({ key, label, type }) => (
          <div key={key}>
            <label className="block text-sm font-medium mb-1">{label}</label>
            <input
              type={type}
              className={`w-full border p-2 rounded ${
                errors[key] ? "border-red-500" : ""
              }`}
              value={(formData as any)[key]}
              onChange={(e) => handleChange(key as keyof SchemeFormData, e.target.value)}
            />
            {errors[key] && (
              <p className="text-red-500 text-xs mt-1">{errors[key]}</p>
            )}
          </div>
        ))}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Beneficiary Type</label>
            <select
              className={`w-full border p-2 rounded ${
                errors.beneficiaryType ? "border-red-500" : ""
              }`}
              value={formData.beneficiaryType}
              onChange={(e) =>
                handleChange("beneficiaryType", e.target.value)
              }
            >
              <option value="">Select</option>
              <option value="Farmer">Farmer</option>
              <option value="Cooperative">Cooperative</option>
              <option value="Agent">Agent</option>
            </select>
            {errors.beneficiaryType && (
              <p className="text-red-500 text-xs mt-1">
                {errors.beneficiaryType}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Unit Value Per Hectare
            </label>
            <input
              type="number"
              className="w-full border p-2 rounded"
              value={formData.unitValuePerHectare}
              onChange={(e) =>
                handleChange("unitValuePerHectare", parseFloat(e.target.value))
              }
            />
          </div>
        </div>

        {/* Total Area & Value */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Total Area (ha)</label>
            <input
              type="number"
              className={`w-full border p-2 rounded ${
                errors.totalArea ? "border-red-500" : ""
              }`}
              value={formData.totalArea}
              onChange={(e) =>
                handleChange("totalArea", parseFloat(e.target.value))
              }
            />
            {errors.totalArea && (
              <p className="text-red-500 text-xs mt-1">{errors.totalArea}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Total Value</label>
            <input
              type="number"
              className={`w-full border p-2 rounded ${
                errors.totalValue ? "border-red-500" : ""
              }`}
              value={formData.totalValue}
              onChange={(e) =>
                handleChange("totalValue", parseFloat(e.target.value))
              }
            />
            {errors.totalValue && (
              <p className="text-red-500 text-xs mt-1">{errors.totalValue}</p>
            )}
          </div>
        </div>

        {/* Date Validation */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Subscription Open Date</label>
            <input
              type="date"
              className="w-full border p-2 rounded"
              value={formData.subscriptionOpenDate}
              onChange={(e) =>
                handleChange("subscriptionOpenDate", e.target.value)
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Subscription Close Date</label>
            <input
              type="date"
              className={`w-full border p-2 rounded ${
                errors.subscriptionCloseDate ? "border-red-500" : ""
              }`}
              value={formData.subscriptionCloseDate}
              onChange={(e) =>
                handleChange("subscriptionCloseDate", e.target.value)
              }
            />
            {errors.subscriptionCloseDate && (
              <p className="text-red-500 text-xs mt-1">
                {errors.subscriptionCloseDate}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Repayment Start Date</label>
            <input
              type="date"
              className={`w-full border p-2 rounded ${
                errors.repaymentStartDate ? "border-red-500" : ""
              }`}
              value={formData.repaymentStartDate}
              onChange={(e) =>
                handleChange("repaymentStartDate", e.target.value)
              }
            />
            {errors.repaymentStartDate && (
              <p className="text-red-500 text-xs mt-1">
                {errors.repaymentStartDate}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Repayment End Date</label>
            <input
              type="date"
              className={`w-full border p-2 rounded ${
                errors.repaymentEndDate ? "border-red-500" : ""
              }`}
              value={formData.repaymentEndDate}
              onChange={(e) =>
                handleChange("repaymentEndDate", e.target.value)
              }
            />
            {errors.repaymentEndDate && (
              <p className="text-red-500 text-xs mt-1">{errors.repaymentEndDate}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <input
            type="checkbox"
            checked={formData.isActive}
            onChange={(e) => handleChange("isActive", e.target.checked)}
          />
          <label>Scheme is Active</label>
        </div>

        <Button type="submit" disabled={saving} className="w-full mt-4">
          {saving ? "Saving..." : "Update Scheme"}
        </Button>
      </form>
    </div>
  );
}
