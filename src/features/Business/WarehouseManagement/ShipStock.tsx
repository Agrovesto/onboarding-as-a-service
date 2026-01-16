
import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import warehouseApis from "@/services/admin/warehouses/warehouseApis";

const ShipStock = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const warehouseId = searchParams.get("warehouseId") || "";
  const stockId = searchParams.get("stockId") || "";
  const [selectedLogistic, setSelectedLogistic] = useState<string>("");

  const [formData, setFormData] = useState({
    warehouseInputInventoryId: stockId,
    quantityLoaded: 0,
    deliveredTo: "",
    deliveredBy: "",
    logisticType: 0,
    deliveryContact: "",
    pickupLocation: "",
    deliveryLocation: "",
    logisticNumber: "",
    status: 2
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
      warehouseId: warehouseId
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      await warehouseApis.shipWarehouseInventory(params, formData);

      toast.success("Logged successfully");
      navigate("/business/warehouse-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };
  const handleLogisticChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedLogistic(e.target.value);
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <h1 className="text-2xl font-bold">Ship Input</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="quantityLoaded" className="text-sm font-medium">
            Quantity Sent
          </label>
          <input
            type="number"
            id="quantityLoaded"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter quantity"
            name="quantityLoaded"
            value={formData.quantityLoaded}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="deliveredTo" className="text-sm font-medium">
            Deliver To
          </label>
          <input
            type="text"
            id="deliveredTo"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Recipient Name"
            name="deliveredTo"
            value={formData.deliveredTo}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="deliveredBy" className="text-sm font-medium">
            Driver  Name
          </label>
          <input
            type="text"
            id="deliveredBy"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter name of delivery person"
            name="deliveredBy"
            value={formData.deliveredBy}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="deliveryContact" className="text-sm font-medium">
            Contact of driver
          </label>
          <input
            type="tel"
            id="deliveryContact"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter delivery person phone number"
            name="deliveryContact"
            value={formData.deliveryContact}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="logisticType" className="text-sm font-medium">
            Means of Transportation
          </label>
          <select
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
            name="logisticType"
            id="logisticType"
            value={selectedLogistic}
            onChange={handleLogisticChange}
          >
            <option value="">Select </option>

            <option key={0} value={0}>
              Truck
            </option>
            <option key={1} value={1}>
              Bus
            </option>
            <option key={2} value={2}>
              Bike
            </option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="pickupLocation" className="text-sm font-medium">
            Pickup Location
          </label>
          <input
            type="text"
            id="pickupLocation"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter pickup location"
            name="pickupLocation"
            value={formData.pickupLocation}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="pickupLocation" className="text-sm font-medium">
            Delivery Location
          </label>
          <input
            type="text"
            id="deliveryLocation"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter delivery location"
            name="deliveryLocation"
            value={formData.deliveryLocation}
            onChange={handleChange}
          />
        </div>


        <div className="flex flex-col gap-2">
          <label htmlFor="logisticNumber" className="text-sm font-medium">
            Plate Number
          </label>
          <input
            type="text"
            id="logisticNumber"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter plate number "
            name="logisticNumber"
            value={formData.logisticNumber}
            onChange={handleChange}
          />
        </div>
        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Logging..." : "Log"}
        </button>
      </form>
    </div>
  );
};

export default ShipStock;
