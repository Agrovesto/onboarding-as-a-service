/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { Cooperatives } from "@/services/admin/cooperatives/types";
import farmerApis from "@/services/admin/farmers/farmerApis";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";

const AssignCooperative = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const farmerId = searchParams.get("farmerId");
  const [cooperatives, setCooperatives] = useState<Cooperatives[]>([]);
  const [selectedCooperative, setSelectedCooperative] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const businessCode = useSelector(selectBusinessCode);
  const getCooperative = async () => {
    try {
     const params= {
                 businessCode: businessCode
               }
               const response = await cooperativeApis.getCooperatives(params);
            setCooperatives(response.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getCooperative();
  }, []);

  // handle select change
  const handleCooperativeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCooperative(e.target.value);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedCooperative)
      return toast.error("Please select a cooperative to assign the farmer");
    setIsLoading(true);
    try {
      const params = {
        farmerId,
        cooperativeId: selectedCooperative,
      };
      const response = await farmerApis.assignFarmer(params);
      toast.success(response?.message);
      navigate("/business/cooperative-and-farmer-management");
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
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Assign Cooperative
        </h1>
        <p className="text-gray-600">
          Assign cooperative to manage the selected farmer.
        </p>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 p-6 bg-white lg:w-1/2 w-full"
        >
          <div className="flex flex-col gap-2 ">
            <label htmlFor="cooperative">Assigned Cooperative</label>
            <select
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              name="cooperative"
              id="cooperative"
              value={selectedCooperative}
              onChange={handleCooperativeChange}
            >
              <option value="">Select Cooperative</option>
              {cooperatives.length > 0 &&
                cooperatives.map((cooperative) => (
                  <option key={cooperative.id} value={cooperative.id}>
                    {cooperative.name}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
          >
            {isLoading ? (
              <span className="flex justify-center items-center gap-2">
                <Loader2 className="animate-spin inline-block" />
                Assigning...
              </span>
            ) : (
              "Assign"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AssignCooperative;
