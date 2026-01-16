/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import bundleMgtApis from "@/services/admin/bundlemgt/bundleMgtApis";
import { useSearchParams } from "react-router-dom";

const BundlePriceUpdate = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [searchParams] = useSearchParams();
  const bundleId = searchParams.get("bundleId");
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    id: bundleId,
    bundleEquityPrice: 0,
    commissionPrice: 0,
    shouldAddCommission: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      shouldAddCommission: e.target.value === "yes",
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    try {
      const params = { businessCode };
      await bundleMgtApis.updateEquity(params, formData as any);
      toast.success("Bundle Equity price updated successfully");
      navigate("/business/input-bundle-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} /> Back
      </button>
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Update Bundle Pricing</h1>
        <p className="text-gray-600">
          Update equity pricing to be paid by farmers for the selected bundle.
        </p>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 p-6 bg-white"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="bundleEquityPrice" className="text-sm font-medium">
              Enter Equity Cash Contribution
            </label>
            <input
              type="number"
              id="bundleEquityPrice"
              className="w-full p-2 border border-gray-300 rounded-md"
              name="bundleEquityPrice"
              value={formData.bundleEquityPrice}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Should Add Commission?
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
          <button
            type="submit"
            disabled={isLoading}
            className="w-full p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
          >
            {isLoading ? "Updating..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BundlePriceUpdate;
