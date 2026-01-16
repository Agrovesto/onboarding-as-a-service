import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { agentManagementApis } from "@/services/agent";

const AgentConfirmStock = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const warehouseId = searchParams.get("warehouseId") || "";
  const stockId = searchParams.get("stockId") || "";
  const reference = searchParams.get("reference") || "";
  const quantity = searchParams.get("quantity") || "";
  const [formData, setFormData] = useState({
    warehouseInputInventoryId: stockId,
    quantityDelivered: 0,
    quantityReceived: 0,
    reference: "",
    status: 5,
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
      warehouseId: warehouseId,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      formData.quantityReceived = formData.quantityDelivered;
      await agentManagementApis.receiveWarehouseInventory(params, formData);

      toast.success("Logged successfully");
      navigate("/agent/warehouse-management");
    } catch (error: any) {
      toast.error(
        error.response.data?.message || "Could not log input delivery"
      );
      console.error(error);
    } finally {
      setIsLoading(false);
    }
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
      <h1 className="text-2xl font-bold">Confirm Receipt</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="quantityDelivered" className="text-sm font-medium">
            Quantity Received
          </label>
          <input
            type="number"
            id="quantityDelivered"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter quantity"
            name="quantityDelivered"
            value={quantity}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="reference" className="text-sm font-medium">
            Reference
          </label>
          <input
            type="text"
            id="reference"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter reference number"
            name="reference"
            value={reference}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Logging..." : "Accept Stock"}
        </button>
      </form>
    </div>
  );
};

export default AgentConfirmStock;
