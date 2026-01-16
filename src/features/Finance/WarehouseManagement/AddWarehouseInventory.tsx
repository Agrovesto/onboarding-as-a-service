/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import warehouseApis from "@/services/admin/warehouses/warehouseApis";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { WarehouseInventoryRequest } from "@/services/admin/warehouses/types";
const AddWarehouseInventory = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const warehouseId = searchParams.get("warehouseId") || "";

  const [isLoading, setIsLoading] = useState(false);

  const businessCode = useSelector(selectBusinessCode);

  const [formData, setData] = useState<WarehouseInventoryRequest>({
    inputName: "",
    inputDescription: "",
    type: "",
    brand: "",
    inputComingFrom: "",
    deliveredTo: "",
    receivedBy: "",
    price: 0,
    size: "",
    unitStockedUp: 0,
    unitBalance: 0,
    id: 0,
  });

  // handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsLoading(true);
    try {
      const params = {
        warehouseId,
        businessCode,
      };
      const payload: WarehouseInventoryRequest = {
        inputName: formData.inputName,
        inputDescription: formData.inputName,
        type: formData.type,
        brand: formData.brand,
        inputComingFrom: formData.inputComingFrom,
        deliveredTo: "",
        receivedBy: "",
        price: formData.price,
        size: formData.size,
        unitStockedUp: formData.unitStockedUp,
        unitBalance: 0,
        id: 0,
      };
      await warehouseApis.addWarehouseInventory(params, payload);
      toast.success("Warehouse assigned successfully");
      navigate("/business/warehouse-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "an error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 flex flex-col gap-4">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Create Input For Warehouse</h1>
        <p className="text-gray-600">Create inventory for the warehouse</p>
        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="inputName" className="text-sm font-medium">
              Name
            </label>
            <input
              type="text"
              id="inputName"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter stock name"
              name="inputName"
              value={formData.inputName}
              onChange={handleChange}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="inputDescription" className="text-sm font-medium">
              Description
            </label>
            <input
              type="text"
              id="inputDescription"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter Description"
              name="inputDescription"
              value={formData.inputDescription}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="type" className="text-sm font-medium">
              Type
            </label>
            <input
              type="text"
              id="type"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter Type (e.g. Fertilizer)"
              name="type"
              value={formData.type}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="brand" className="text-sm font-medium">
              Brand
            </label>
            <input
              type="text"
              id="brand"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter Brand (e.g. Dangote)"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="size" className="text-sm font-medium">
              Size
            </label>
            <input
              type="text"
              id="size"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter size (e.g. 10kg)"
              name="size"
              value={formData.size}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="size" className="text-sm font-medium">
              Price
            </label>
            <input
              type="number"
              id="price"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder=""
              name="price"
              value={formData.price}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="unitStockedUp" className="text-sm font-medium">
              Unit To send to selected Warehouse
            </label>
            <input
              type="number"
              id="unitStockedUp"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder=""
              name="unitStockedUp"
              value={formData.unitStockedUp}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="inputComingFrom" className="text-sm font-medium">
              Sender&apos;s Location
            </label>
            <input
              type="text"
              id="inputComingFrom"
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="Enter location where input is being sent"
              name="inputComingFrom"
              value={formData.inputComingFrom}
              onChange={handleChange}
            />
          </div>
          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Adding..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddWarehouseInventory;
