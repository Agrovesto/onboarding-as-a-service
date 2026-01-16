import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";

import warehouseApis from "@/services/admin/warehouses/warehouseApis";
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
} from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";

const AddWarehouse = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();

  const [stateSearchTerm, setStateSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    location: "",
    state: "",
    lga: "",
    capacity: "",
  });
  const getStates = async () => {
    try {
      const response: StatesResponse = await sharedApis.getStates();
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getStates();
  }, []);

  const filteredStates = states?.length
    ? states.filter((state: States) =>
        state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
      )
    : [];

  const filteredLgas = cities?.length
    ? cities.filter((lga: Cities) =>
        lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
      )
    : [];

  const getCities = async () => {
    try {
      const response: CitiesResponse = await sharedApis.getCities(
        Number(selectedState?.stateId)
      );
      setCities(response.data);
    } catch (error) {
      console.error("Error fetching cities:", error);
    }
  };

  useEffect(() => {
    if (selectedState) {
      getCities();
    }
  }, [selectedState]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      await warehouseApis.createWarehouse(params, formData);

      toast.success("Warehouse created successfully");
      navigate("/business/warehouse-management");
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
      <h1 className="text-2xl font-bold">Add Warehouse</h1>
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
          <label htmlFor="capacity" className="text-sm font-medium">
            Capacity
          </label>
          <input
            type="text"
            id="capacity"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter capacity"
            name="capacity"
            value={formData.capacity}
            onChange={handleChange}
          />
        </div>
        <div className="relative">
          <label
            htmlFor="state"
            className="block text-sm font-medium text-primary50 mb-1"
          >
            Select state
          </label>
          <div
            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
            onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
          >
            <input
              type="text"
              id="state"
              name="state"
              value={selectedState?.state ? selectedState?.state : ""}
              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                stateSearchTerm ? "text-gray-800" : "text-gray-500"
              }`}
              placeholder="Search or select state"
              readOnly
            />
            <ChevronDown className="text-gray-400" />
          </div>

          {isStateDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                <div className="relative">
                  <input
                    type="text"
                    value={stateSearchTerm}
                    onChange={(e) => setStateSearchTerm(e.target.value)}
                    className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                    placeholder="Search states..."
                  />
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                </div>
              </div>
              {filteredStates.map((st) => (
                <div
                  key={st.state}
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => {
                    setSelectedState(st);
                    setFormData((prev) => ({ ...prev, state: st.state }));
                    setIsStateDropdownOpen(false);
                    setStateSearchTerm("");
                  }}
                >
                  {st.state}
                </div>
              ))}
              {filteredStates.length === 0 && (
                <div className="px-4 py-2 text-gray-500">No state found</div>
              )}
            </div>
          )}
        </div>
        <div className="relative">
          <label
            htmlFor="lga"
            className="block text-sm font-medium text-primary50 mb-1"
          >
            Select Lga
          </label>
          <div
            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
            onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
          >
            <input
              type="text"
              id="lga"
              name="lga"
              value={selectedLga?.name ? selectedLga.name : ""}
              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                stateSearchTerm ? "text-gray-800" : "text-gray-500"
              }`}
              placeholder="Search or select lga"
              readOnly
            />
            <ChevronDown className="text-gray-400" />
          </div>

          {isLgaDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                <div className="relative">
                  <input
                    type="text"
                    value={lgaSearchTerm}
                    onChange={(e) => setLgaSearchTerm(e.target.value)}
                    className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                    placeholder="Search lga..."
                  />
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                </div>
              </div>
              {filteredLgas.map((lga) => (
                <div
                  key={lga.name}
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => {
                    setSelectedLga(lga);
                    setFormData((prev) => ({ ...prev, city: lga.name }));
                    setIsLgaDropdownOpen(false);
                    setLgaSearchTerm("");
                  }}
                >
                  {lga.name}
                </div>
              ))}
              {filteredLgas.length === 0 && (
                <div className="px-4 py-2 text-gray-500">No lga found</div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="location" className="text-sm font-medium">
            Location
          </label>
          <input
            type="text"
            id="location"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter location"
            name="location"
            value={formData.location}
            onChange={handleChange}
          />
        </div>
        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Adding..." : "Add Warehouse"}
        </button>
      </form>
    </div>
  );
};

export default AddWarehouse;
