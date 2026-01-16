import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, TrashIcon } from "lucide-react";
import toast from "react-hot-toast";
import bundleMgtApis from "@/services/admin/bundlemgt/bundleMgtApis";
import warehouseApis from "@/services/admin/warehouses/warehouseApis";
import { Warehouse, WarehouseInventory } from "@/services/admin/warehouses/types";
import { BundleMgtRequest, OtherBundlePaymentCostModel } from "@/services/admin/bundlemgt/types";
const AddBundle = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState(0);
  const [inventoryItems, setInventoryItems] = useState<WarehouseInventory[]>([]);

  const [formData, setFormData] = useState<BundleMgtRequest>({
    name: "",
    description: "",
    bundlePrice: 0,
    warehouseId: 0,
    bundleEquityPrice: 0,
    equityPercentage: 0,
    commissionPrice: 0,
    maturityDate: new Date().toISOString().slice(0, 16),
    shouldAddCommission: false,
    isPercentageEquity: false,
    bundlePackage: [],
    otherBundlePaymentCosts: []
  });

  useEffect(() => {
    const getWarehouses = async () => {
      try {
        const response = await warehouseApis.getWarehouses({
          pageSize: 10,
          pageNumber: 1,
          businessCode: businessCode
        });
        setWarehouses(response.data);
      } catch (error) {
        console.error("Error fetching warehouses", error);
      }
    };
    getWarehouses();
  }, []);

  const handleWarehouseChange = async (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    console.log('warehouseId' + e.target.value);
    const warehouseId = Number(e.target.value);
    setSelectedWarehouse(warehouseId);
    setFormData((prev) => ({
      ...prev,
      warehouseId,
      bundlePackage: []
    }));

    try {
      const params = {
        warehouseId: e.target.value,
        businessCode: businessCode
      };
      const response = await warehouseApis.getWarehouseInventory(params);
      setInventoryItems(response.data);
    } catch (error) {
      console.error("Error fetching inventory items:", error);
    }
  };

  useEffect(() => {
    const totalPackageCost = formData.bundlePackage.reduce((sum, item) => sum + item.price, 0);
    const totalOtherCost = formData.otherBundlePaymentCosts.reduce((sum, item) => sum + item.amount, 0);
    setFormData((prev) => ({
      ...prev,
      bundlePrice: totalPackageCost + totalOtherCost,
    }));
  }, [formData.bundlePackage, formData.otherBundlePaymentCosts]);

  const handleInventorySelect = (index: number, inventoryId: number) => {
    const inventory = inventoryItems.find((item) => item.id === inventoryId);
    if (!inventory) return;

    const updated = [...formData.bundlePackage];
    updated[index].name = inventory.inputName;
    updated[index].warehouseInputInventoryId = inventory.id;
    updated[index].unit = 1;
    updated[index].unitBalance = inventory.unitBalance;
    updated[index].price = inventory.price;

    setFormData((prev) => ({ ...prev, bundlePackage: updated }));
  };

  const handleUnitChange = (index: number, unit: number) => {
    const updated = [...formData.bundlePackage];
    const item = inventoryItems.find((inv) => inv.id === updated[index].warehouseInputInventoryId);
    if (!item) return;

    updated[index].unit = unit;
    updated[index].price = unit * item.price;

    setFormData((prev) => ({ ...prev, bundlePackage: updated }));
  };
  const addBundlePackage = () => {
    setFormData((prev) => ({
      ...prev,
      bundlePackage: [...prev.bundlePackage, { name: "", unit: 0, price: 0, unitBalance: 0, warehouseInputInventoryId: 0 }],
    }));
  };
  const handleOtherCostChange = (
    index: number,
    field: keyof OtherBundlePaymentCostModel,
    value: string | number
  ) => {
    const updated = [...formData.otherBundlePaymentCosts];

    // Type-safe value assignment
    updated[index] = {
      ...updated[index],
      [field]: field === "amount" ? Number(value) : String(value),
    };

    setFormData((prev) => ({ ...prev, otherBundlePaymentCosts: updated }));
  };

  const addOtherBundleCost = () => {
    setFormData((prev) => ({
      ...prev,
      otherBundlePaymentCosts: [...prev.otherBundlePaymentCosts, { name: "", description: "", amount: 0 }],
    }));
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };
  const handleEquityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    const parsedValue = type === "checkbox" ? checked : name === "equityPercentage" || name === "bundleEquityPrice" ? Number(value) : value;

    setFormData((prev) => ({
      ...prev,
      [name]: parsedValue,
    }));
  };
  useEffect(() => {
    if (formData.isPercentageEquity && formData.equityPercentage > 0) {
      const calculatedEquity = (formData.bundlePrice * formData.equityPercentage) / 100;
      setFormData((prev) => ({
        ...prev,
        bundleEquityPrice: Math.round(calculatedEquity), // optional: rounding
      }));
    }
  }, [formData.bundlePrice, formData.equityPercentage, formData.isPercentageEquity]);

  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      shouldAddCommission: e.target.value === "yes",
    }));
  };
  const handleEquityRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      isPercentageEquity: e.target.value === "yes",
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (formData.isPercentageEquity) {
      if (formData.equityPercentage > 100) {
        toast.error("Equity percentage cannot exceed 100%");
        return;
      }
      if (formData.equityPercentage < 0) {
        toast.error("Equity percentage cannot be negative");
        return;
      }
    }
    if (formData.shouldAddCommission) {

      if (formData.commissionPrice < 0) {
        toast.error("Commission price cannot be negative");
        return;
      }
    }


    if (!selectedWarehouse) return;
    setIsLoading(true);
    try {
      await bundleMgtApis.createBundles({ businessCode }, formData);
      toast.success("Bundle created successfully");
      navigate("/business/input-bundle-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };
  const removeBundlePackage = (index: number) => {
    const updated = [...formData.bundlePackage];
    updated.splice(index, 1);
    setFormData((prev) => ({ ...prev, bundlePackage: updated }));
  };
  const removeOtherBundleCost = (index: number) => {
    const updated = [...formData.otherBundlePaymentCosts];
    updated.splice(index, 1);
    setFormData((prev) => ({ ...prev, otherBundlePaymentCosts: updated }));
  };
  return (
    <div className="flex flex-col gap-4 p-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} /> Back
      </button>
      <h1 className="text-2xl font-bold">Add Bundle</h1>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 p-6 bg-white"
      >
        <div className="flex flex-col gap-2 ">
          <select value={formData.warehouseId} onChange={handleWarehouseChange} className="w-full border p-2 rounded">
            <option value={0}>Select Warehouse</option>
            {warehouses.map((wh) => (
              <option key={wh.id} value={wh.id}>{wh.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <input name="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border p-2 rounded" />

        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="maturityDate" className="text-sm font-medium"> Set Maturity Date</label>
              <input
                type="datetime-local"
                name="maturityDate"
                value={formData.maturityDate}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">
            Description
          </label>
          <textarea name="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full border p-2 rounded" />

        </div>
        {/* Bundle Packages */}
        <div className="pt-4 border-t">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">Bundle Package Content</h3>
            <button type="button" onClick={addBundlePackage} className="text-blue-600 text-sm">+ Add Package</button>
          </div>
          {formData.bundlePackage.map((pkg, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2 items-center">
              <select
                value={pkg.warehouseInputInventoryId}
                onChange={(e) => handleInventorySelect(index, Number(e.target.value))}
                className="border p-2 rounded"
              >
                <option value={0}>Select Inventory</option>
                {inventoryItems.map((item) => (
                  <option key={item.id} value={item.id}>{item.inputName}</option>
                ))}
              </select>
              <label htmlFor="" className="text-sm font-medium">
                {pkg.unitBalance} Available unit</label>

              <input
                type="number"
                placeholder="Unit"
                value={pkg.unit}
                className="border p-2 rounded"
                onChange={(e) => handleUnitChange(index, Number(e.target.value))}

              />

              <input
                type="number"
                placeholder="Price"
                value={pkg.price}
                readOnly
                className="border p-2 rounded bg-gray-100"
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (value < 0) {
                    toast.error("Price cannot be negative");
                    return;
                  }
                  setFormData((prev) => ({ ...prev, price: value }));
                }}
                min={0}

              />

              <div className="flex justify-center">
                <TrashIcon onClick={() => removeBundlePackage(index)} />
              </div>
            </div>
          ))}
        </div>

        {/* Other Costs */}
        <div className="pt-4 border-t">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">Other Costs</h3>
            <button type="button" onClick={addOtherBundleCost} className="text-blue-600 text-sm">+ Add Cost</button>
          </div>
          {formData.otherBundlePaymentCosts.map((cost, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
              <input
                placeholder="Name"
                value={cost.name}
                onChange={(e) => handleOtherCostChange(index, "name", e.target.value)}
                className="border p-2 rounded"
              />
              <input
                placeholder="Description"
                value={cost.description}
                onChange={(e) => handleOtherCostChange(index, "description", e.target.value)}
                className="border p-2 rounded"
              />
              <input
                type="number"
                placeholder="Amount"
                value={cost.amount}
                onChange={(e) => handleOtherCostChange(index, "amount", e.target.value)}
                className="border p-2 rounded"
              />
              <div className="flex justify-center">
                <TrashIcon onClick={() => removeOtherBundleCost(index)} />
              </div>
            </div>

          ))}
        </div>
        <div className="pt-4 border-t">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold">Enter Bundle Equity Fee (Cash contribution)</h3>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Is Equity Percentage based?
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="isPercentageEquity"
                  value="yes"
                  checked={formData.isPercentageEquity}
                  onChange={handleEquityRadioChange}
                />
                Yes
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="isPercentageEquity"
                  value="no"
                  checked={!formData.isPercentageEquity}
                  onChange={handleEquityRadioChange}
                />
                No
              </label>
            </div>
          </div>
          {formData.isPercentageEquity && (
            <div className="flex flex-col gap-2">
              <label htmlFor="equityPercentage" className="text-sm font-medium">Enter Percentage</label>
              <input
                type="number"
                id="equityPercentage"
                className="w-full p-2 border border-gray-300 rounded-md"
                name="equityPercentage"
                value={formData.equityPercentage}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (value < 0) {
                    toast.error("Equity percentage cannot be negative");
                    return;
                  }
                  if (value > 100) {
                    toast.error("Equity percentage cannot exceed 100%");
                    return;
                  }
                  setFormData((prev) => ({ ...prev, equityPercentage: value }));
                }}
                min={0}
                max={100}
              />


            </div>
          )}

          {!formData.isPercentageEquity && (
            <div className="flex flex-col gap-2">
              <label htmlFor="bundleEquityPrice" className="text-sm font-medium">Enter Bundle Equity Price</label>
              <input
                type="number"
                id="bundleEquityPrice"
                className="w-full p-2 border border-gray-300 rounded-md"
                name="bundleEquityPrice"
                value={formData.bundleEquityPrice}
                onChange={handleEquityChange}
                disabled={formData.isPercentageEquity}
              />
            </div>
          )}


        </div>


        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">
            Wallet Commission Fee?
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="shouldAddCommission"
                value="yes"
                checked={formData.shouldAddCommission}
                onChange={handleRadioChange}
              />
              Yes
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="shouldAddCommission"
                value="no"
                checked={!formData.shouldAddCommission}
                onChange={handleRadioChange}
              />
              No
            </label>
          </div>
        </div>
        {formData.shouldAddCommission && (
          <div className="flex flex-col gap-2">
            <label htmlFor="commissionPrice" className="text-sm font-medium">
              Enter Associated Commission
            </label>
            <input
              type="number"
              id="commissionPrice"
              className="w-full p-2 border border-gray-300 rounded-md"
              name="commissionPrice"
              value={formData.commissionPrice}
              onChange={handleChange}
            />
          </div>
        )}
        <div className="text-right font-semibold">
          Bundle Price: ₦{formData.bundlePrice.toLocaleString()}
        </div>
        <div className="text-right font-semibold">
          Bundle Equity Price: ₦{formData.bundleEquityPrice.toLocaleString()}
        </div>
        <div className="text-right font-semibold">
          Wallet Fee: ₦{formData.commissionPrice.toLocaleString()}
        </div>




        <button
          type="submit"
          disabled={isLoading}
          className="w-full p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
        >
          {isLoading ? "Adding..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default AddBundle;
