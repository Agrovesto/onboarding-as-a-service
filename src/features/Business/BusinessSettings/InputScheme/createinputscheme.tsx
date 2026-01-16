import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import settingsApis from "@/services/admin/settings/settingsApi";
import toast from "react-hot-toast";
import { OrganizationConfig } from "@/services/admin/settings/types";
import { Textarea } from "@headlessui/react";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Warehouse } from "@/services/admin/warehouses/types";
import warehouseApis from "@/services/admin/warehouses/warehouseApis";

interface Target {
  targetType: string;
  targetId: string;
}

interface SchemeForm {
  schemeName: string;
  schemeCode: string;
  description: string;
  commodity: string;
  beneficiaryType: string;
  totalArea: number;
  totalValue: number;
  fundingSource: string;
  season: string;
  warehouseId: string;
  inputFinancingConfigurationId: number;
  configurationCode: string;
  isActive: boolean;
  unitValuePerHectare: number;
  repaymentStartDate: string;
  repaymentEndDate: string;
  subscriptionOpenDate: string;
  subscriptionCloseDate: string;
  targets: Target[];
}


const CreateInputFinancingScheme = () => {
    const [configs, setConfigs] = useState<OrganizationConfig | null>(null);

  const businessCode = useSelector(selectBusinessCode);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<SchemeForm>({
    schemeName: "",
    schemeCode: "",
    description: "",
    commodity: "",
    beneficiaryType: "",
    totalArea: 0,
    totalValue: 0,
    fundingSource: "",
    season: "",
    warehouseId: "",
    inputFinancingConfigurationId: 0,
    configurationCode: "",
    isActive: true,
    unitValuePerHectare: 0,
    repaymentStartDate: "",
    repaymentEndDate: "",
    subscriptionOpenDate: "",
    subscriptionCloseDate: "",
    targets: [{ targetType: "", targetId: "" }],
  });
  const [isInWarehouse, setIsInWarehouse] = useState<boolean>(false);
const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");

// Fetch warehouses (example)
useEffect(() => {
  const fetchWarehouses = async () => {
    try {
      const params = {
        pageSize:100,
        pageNumber:1,
        businessCode
      };
      const res = await warehouseApis.getWarehouses(params); // Replace with your actual warehouse API
      setWarehouses(res.data || []);
      console.log('warehouse',res.data);
    } catch {
      toast.error("Failed to load warehouses");
      setWarehouses([]);
    }
  };
  fetchWarehouses();
}, []);

const handleWarehouseChange = (warehouseId: string) => {
  setSelectedWarehouse(warehouseId);
  handleChange("warehouseId", warehouseId);
};
  // Fetch existing configurations
  useEffect(() => {
    const fetchConfigs = async () => {
      try {
        const res = await settingsApis.getOrgConfig();
        if (res?.data?.inputFinancingConfig) {
          setConfigs(res.data);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchConfigs();
  }, []);

  const handleChange = (field: keyof SchemeForm, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  // const handleTargetChange = (index: number, field: keyof Target, value: any) => {
  //   const updatedTargets = [...formData.targets];
  //   updatedTargets[index][field] = value;
  //   setFormData({ ...formData, targets: updatedTargets });
  // };

  // const addTarget = () => {
  //   setFormData({
  //     ...formData,
  //     targets: [...formData.targets, { targetType: "", targetId: "" }],
  //   });
  // };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const params = {
      businessCode: businessCode
    };
      await settingsApis.createFinancingScheme(params,formData);
      toast.success("Input financing scheme created successfully!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Unable to create scheme");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="max-w-5xl mx-auto p-8 space-y-6 bg-gray-50 rounded-2xl shadow-md overflow-y-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Create Input</h1>


      {/* === CONFIGURATION === */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">Configuration Mapping</h2>
        <p className="text-gray-500 text-sm">Select one of the project configurations defined earlier for this scheme.</p>
        <select
          value={formData.configurationCode}
          onChange={(e) => {
             configs?.inputFinancingConfig.find((c) => c.configurationCode === e.target.value);
            handleChange("configurationCode", e.target.value);
           // handleChange("inputFinancingConfigurationId", selected?.id || 0);
          }}
          className="border rounded-md px-3 py-2 w-full"
        >
          <option value="">Select Configuration</option>
          {configs?.inputFinancingConfig.map((config) => (
            <option key={config.configurationCode} value={config.configurationCode}>
              {config.configurationName }
              {/* || `Configuration ${config.}`} 
              ({config.beneficiaryType}) */}
            </option>
          ))}
        </select>
      </Card>
      {/* === BASIC INFO === */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">Input Name </span>
            <input placeholder="Scheme Name" 
          value={formData.schemeName} 
          className="border rounded-lg px-3 py-2"
          onChange={(e) => handleChange("schemeName", e.target.value)} 
          />
          </label>
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
              Input Code (e.g Pump 200)</span>
        
          <input placeholder="Scheme Code"
           value={formData.schemeCode} 
           
          className="border rounded-lg px-3 py-2"
           onChange={(e) => handleChange("schemeCode", e.target.value)} 
           />
           </label>
           <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Commodity (e.g Maize)</span>        
          <input 
          placeholder="Commodity (e.g., Cassava)"
           value={formData.commodity}
          className="border rounded-lg px-3 py-2"
           onChange={(e) => handleChange("commodity", e.target.value)}
            />
            </label>
            <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Beneficiary (Farmer/Cooperative)</span>
        
          <input 
          placeholder="Beneficiary Type (Farmer/Cooperative)"
           value={formData.beneficiaryType}           
          className="border rounded-lg px-3 py-2"
            onChange={(e) => handleChange("beneficiaryType", e.target.value)} 
            />
            </label>
              <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Input Description</span>
        
          <Textarea placeholder="Description" 
          value={formData.description} 
          onChange={(e) => handleChange("description", e.target.value)} 
          className="col-span-2" />
            </label>
        </div>
      </Card>

      {/* === FINANCIALS === */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">Financial Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Minimum land requirement(hectare)</span>        
          <input type="number"
           placeholder="Total Area (hectares)" 
          value={formData.totalArea} 
          
              className="border rounded-lg px-3 py-2"
          onChange={(e) => handleChange("totalArea", parseFloat(e.target.value))} 
          />
          </label>
        <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Input Worth (e.g 100,000) </span> 
          <input type="number" 
          placeholder="Total Value (₦)" 
          
              className="border rounded-lg px-3 py-2"
          value={formData.totalValue} onChange={(e) => handleChange("totalValue", parseFloat(e.target.value))} 
          />
          </label>
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Unit per subscription</span> 
          <input
           type="number"
            placeholder="Unit Value per Hectare (₦)"
             value={formData.unitValuePerHectare} 
             
              className="border rounded-lg px-3 py-2"
             onChange={(e) => handleChange("unitValuePerHectare", parseFloat(e.target.value))}
              />
          </label>
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Funding Source</span> 
          
          <input 
          placeholder="Funding Source" 
          value={formData.fundingSource} 
          
              className="border rounded-lg px-3 py-2"
          onChange={(e) => handleChange("fundingSource", e.target.value)} 
          />
          </label>
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">
            Season (e.g., 2025)</span> 
          
          <input
           placeholder="Season (e.g., 2025)" 
           value={formData.season}
           
              className="border rounded-lg px-3 py-2"
            onChange={(e) => handleChange("season", e.target.value)}
             />
             </label>
             {/* --- Input Warehouse Logic --- */}
{/* --- Input Warehouse Logic --- */}
<div className="md:col-span-2 space-y-3 bg-gray-50 p-4 rounded-xl shadow-sm border">
  <p className="font-medium text-gray-800">Is the Input in a Warehouse?</p>

  <div className="flex gap-6 mt-2">
    <label className="flex items-center gap-2">
      <input
        type="radio"
        name="isInWarehouse"
        value="yes"
        checked={isInWarehouse === true}
        onChange={() => {
          setIsInWarehouse(true);
          handleChange("warehouseId", "");
        }}
      />
      <span>Yes</span>
    </label>

    <label className="flex items-center gap-2">
      <input
        type="radio"
        name="isInWarehouse"
        value="no"
        checked={isInWarehouse === false}
        onChange={() => {
          setIsInWarehouse(false);
          handleChange("warehouseId", "");
          setSelectedWarehouse("");
        }}
      />
      <span>No</span>
    </label>
  </div>

  {/* Conditionally show warehouse dropdown */}
  {isInWarehouse && (
    <div className="mt-4">
      <label className="block font-medium text-sm text-gray-700 mb-1">
        Select Warehouse
      </label>
      <select
        className="p-2 border rounded-md w-full bg-white"
        value={selectedWarehouse}
        onChange={(e) => handleWarehouseChange(e.target.value)}
      >
        <option value="">-- Select Warehouse --</option>

        {/* ✅ Use optional chaining to be 100% safe */}
        {warehouses?.map((warehouse) => (
          <option key={warehouse.id} value={warehouse.id}>
            {warehouse.name}
          </option>
        ))}
      </select>
    </div>
  )}
</div>


  
</div>

      </Card>


      {/* === DATE SETTINGS === */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">Timeline</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label>Repayment Start Date</label>
          <input type="date" 
          value={formData.repaymentStartDate} 
          
              className="border rounded-lg px-3 py-2"
          onChange={(e) => handleChange("repaymentStartDate", e.target.value)} />

          <label>Repayment End Date</label>
          <input type="date" 
          value={formData.repaymentEndDate} 
              className="border rounded-lg px-3 py-2"
          onChange={(e) => handleChange("repaymentEndDate", e.target.value)} />

          <label>Subscription Open Date</label>
          <input type="date"
           value={formData.subscriptionOpenDate} 
              className="border rounded-lg px-3 py-2"
           onChange={(e) => handleChange("subscriptionOpenDate", e.target.value)} />

          <label>Subscription Close Date</label>
          <input type="date"
           value={formData.subscriptionCloseDate}
              className="border rounded-lg px-3 py-2"
            onChange={(e) => handleChange("subscriptionCloseDate", e.target.value)} />
        </div>
      </Card>

      {/* === TARGET SETTINGS === */}
      {/* <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">Target Beneficiaries</h2>
        {formData.targets.map((target, idx) => (
          <div key={idx} className="grid grid-cols-2 gap-4">
            <input placeholder="Target Type (e.g., Cooperative)" value={target.targetType} onChange={(e) => handleTargetChange(idx, "targetType", e.target.value)} />
            <input placeholder="Target ID (Unique Reference)" value={target.targetId} onChange={(e) => handleTargetChange(idx, "targetId", e.target.value)} />
          </div>
        ))}
        <Button variant="outline" onClick={addTarget}>
          + Add Another Target
        </Button>
      </Card> */}

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={loading}>
          {loading ? "Creating..." : "Create Scheme"}
        </Button>
      </div>
    </div>
  );
};

export default CreateInputFinancingScheme;
