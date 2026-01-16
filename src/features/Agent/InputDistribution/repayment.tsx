/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {  useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { agentManagementApis } from "@/services/agent";
const LogRepayment = () => {
  const navigate = useNavigate();
const [searchParams] = useSearchParams();
  const userId = searchParams.get("userId");
  const bunldeId = searchParams.get("bunldeId");
const [selectedMode, setSelectedMode] = useState<number>(0);
 
  const [isLoading, setIsLoading] = useState(false);
  const businessCode = useSelector(selectBusinessCode);

  const [formData, setFormData] = useState<any>({
    amountOrEquivalent: 0,
    repaymentMode: 0,
    paidOn:new Date().toISOString().slice(0, 16),
  });
 
 

  // handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // if (!selectedMode) {
    //   return toast.error("Please complete all required selections");
    // }
    setIsLoading(true);
    try {
      const params = {
        businessCode,
               env: import.meta.env.VITE_ENV,
        userId: userId as string,
        bundleInterestid: Number(bunldeId) ,
      };
      await agentManagementApis.confirmRepayment(params, formData);
      toast.success("Repayment successfully saved");
      navigate("/agent/input-distribution");
    } catch (error: any) {
      toast.error(error.response.data?.message || "an error occurred");
    } finally {
      setIsLoading(false);
    }
  };
 const handleDayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const repaymentMode = Number(e.target.value);
    setSelectedMode(repaymentMode);
    setFormData((prev: any) => ({
      ...prev,
      repaymentMode,
    }));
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
        <h1 className="text-2xl font-semibold">Farm Repayment</h1>
        <p className="text-gray-600">Log Input subscription repayment for farmer</p>
        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          <div className="flex flex-col gap-2 ">
           <label htmlFor="paidOn" className="text-sm font-medium">Transaction Date</label>
              <input
                type="datetime-local"
                name="paidOn"
                value={formData.paidOn}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
          </div>


          <div className="flex flex-col gap-2">
            <label htmlFor="amountOrEquivalent" className="text-sm font-medium">
              Amount Paid/ Equivalent Produce Amount
            </label>
            <input
              type="number"
              id="amountOrEquivalent"
              className="w-full p-2 border border-gray-300 rounded-md"
              name="amountOrEquivalent"
              value={formData.amountOrEquivalent}
              onChange={handleChange}
            />
          </div>

          <div className="flex flex-col gap-2">
           <label htmlFor="repaymentMode" className="text-sm font-medium">
                Repayment Method
              </label>
              <select
                id="repaymentMode"
                name="repaymentMode"
                value={selectedMode}
                onChange={handleDayChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                 <option value="">Select unit</option>
                <option value={0}>Cash</option>
                <option value={1}>Crop</option>
            
              </select>

          </div>

          <button
            type="submit"
            className="bg-green-500 text-white p-2 rounded-md"
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LogRepayment;
