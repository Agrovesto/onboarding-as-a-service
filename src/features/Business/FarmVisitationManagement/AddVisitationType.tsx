/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import farmvisitationApis from "@/services/admin/farmvisitation/farmvisitationApis";

const AddVisitationType = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      await farmvisitationApis.createType(params, formData);

      toast.success("Type created successfully");
      navigate("/business/farm-visitation-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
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
      <h1 className="text-2xl font-bold">Add Visitation Type</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <input
            type="text"
            id="name"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter name"
            name="name"
            value={formData.name}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <input
            type="text"
            id="description"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter description"
            name="description"
            value={formData.description}
            onChange={handleChange}
          />
        </div>
        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Adding..." : "Add Type"}
        </button>
      </form>
    </div>
  );
};

export default AddVisitationType;
