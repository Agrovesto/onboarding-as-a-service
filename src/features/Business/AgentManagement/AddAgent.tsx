import agentApis from "@/services/admin/agents/agentApis";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";
import {
  Bank,
  BankResponse,
  Cities,
  CitiesResponse,
  States,
  WardResponse,
  Wards,
  StatesResponse,
} from "@/services/admin/agents/types";

import { sharedApis } from "@/services/shared";
const AddAgent = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  // const [cities, setCities] = useState<Cities[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  //const [selectedCity, setSelectedCity] = useState<Cities | null>(null);
  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);

  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);

  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);

  const [wards, setWards] = useState<Wards[]>([]);

  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [selectedWard, setSelectedWard] = useState<Wards>();

  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [wardSearchTerm, setWardSearchTerm] = useState("");

  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const [selectedGender, setSelectedGender] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    phoneNumber: "",
    email: "",
    dateOfBirth: "",
    pin: "",
    password: "",
    location: "",
    state: "",
    gender: "",
    lga: "",
    bvn: "",
    nin: "",
    bankAccount: "",
    bankName: "",
    UserType: "Agent",

    ward: "",
  });

  //fetch banks
  const getBanks = async () => {
    try {
      const response: BankResponse = await sharedApis.getBanks();
      setBanks(response.data);
    } catch (error) {
      console.error("Error fetching banks:", error);
    }
  };

  const getStates = async () => {
    try {
      const response: StatesResponse = await sharedApis.getStates();
      setStates(response.data);
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  };
  useEffect(() => {
    getBanks();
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

  const filteredWards = wards?.length
    ? wards.filter((ward: Wards) =>
        ward.name.toLowerCase().includes(wardSearchTerm.toLowerCase())
      )
    : [];

  const getWards = async () => {
    try {
      const response: WardResponse = await sharedApis.getWards(
        Number(selectedLga?.lgaId)
      );
      setWards(response.data);
    } catch (error) {
      console.error("Error fetching wards:", error);
    }
  };

  useEffect(() => {
    if (selectedLga) {
      getWards();
    }
  }, [selectedLga]);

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

  const filteredBanks = banks?.length
    ? banks.filter((bank: Bank) =>
        bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await agentApis.createAgent(params, formData);

      toast.success(response?.message);
      navigate("/business/agent-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
    } finally {
      setIsLoading(false);
    }
  };
  //  const handleLgaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //     const lga = e.target.value;
  //     setSelectedLga(lga);
  //     setFormData((prev) => ({
  //       ...prev,
  //       lga,
  //     }));
  //   };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  const handleGenderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gender = e.target.value;
    setSelectedGender(gender);
    setFormData((prev) => ({
      ...prev,
      gender,
    }));
  };
  const formatInputDate = (date: string) => {
    if (!date) return "";
    const dateObj = new Date(date);
    return dateObj.toISOString().split("T")[0];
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
      <h1 className="text-2xl font-bold">Add Agent</h1>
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
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            type="text"
            id="email"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter email"
            name="email"
            value={formData.email}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="phoneNumber" className="text-sm font-medium">
            Phone Number
          </label>
          <input
            type="text"
            id="phoneNumber"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter phone number"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="gender" className="text-sm font-medium">
            Select Gender
          </label>
          <select
            id="gender"
            name="gender"
            value={selectedGender}
            onChange={handleGenderChange}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="">Select a gender</option>
            {["Male", "Female"].map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="userType" className="text-sm font-medium">
            Date of Birth
          </label>
          <input
            type="date"
            id="dateOfBirth"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter date of birth"
            name="dateOfBirth"
            value={formatInputDate(formData.dateOfBirth)}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="pin" className="text-sm font-medium">
            Pin
          </label>
          <input
            type="text"
            id="pin"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter pin"
            name="pin"
            value={formData.pin}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <input
            type="text"
            id="password"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter password"
            name="password"
            value={formData.password}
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

        <div className="relative">
          <label
            htmlFor="ward"
            className="block text-sm font-medium text-primary50 mb-1"
          >
            Select Ward
          </label>
          <div
            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
            onClick={() => setIsWardDropdownOpen(!isWardDropdownOpen)}
          >
            <input
              type="text"
              id="ward"
              name="ward"
              value={selectedWard?.name ? selectedWard.name : ""}
              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                stateSearchTerm ? "text-gray-800" : "text-gray-500"
              }`}
              placeholder="Search or select ward"
              readOnly
            />
            <ChevronDown className="text-gray-400" />
          </div>

          {isWardDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                <div className="relative">
                  <input
                    type="text"
                    value={wardSearchTerm}
                    onChange={(e) => setWardSearchTerm(e.target.value)}
                    className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                    placeholder="Search lga..."
                  />
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                </div>
              </div>
              {filteredWards.map((wd) => (
                <div
                  key={wd.name}
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => {
                    setSelectedWard(wd);
                    setFormData((prev) => ({ ...prev, ward: wd.name }));
                    setIsWardDropdownOpen(false);
                    setWardSearchTerm("");
                  }}
                >
                  {wd.name}
                </div>
              ))}
              {filteredWards.length === 0 && (
                <div className="px-4 py-2 text-gray-500">No ward found</div>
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
        <div className="flex flex-col gap-2">
          <label htmlFor="bvn" className="text-sm font-medium">
            Bvn
          </label>
          <input
            type="text"
            id="bvn"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter bvn"
            name="bvn"
            value={formData.bvn}
            pattern="\d{11}"
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="nin" className="text-sm font-medium">
            Nin
          </label>
          <input
            type="text"
            id="nin"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter nin"
            name="nin"
            pattern="\d{11}"
            value={formData.nin}
            onChange={handleChange}
          />
        </div>
        <div className="relative">
          <label
            htmlFor="bank"
            className="block text-sm font-medium text-primary50 mb-1"
          >
            Select bank
          </label>
          <div
            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <input
              type="text"
              id="bank"
              value={selectedBank ? selectedBank?.bankname : ""}
              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${
                searchTerm ? "text-gray-800" : "text-gray-500"
              }`}
              placeholder="Search or select bank"
              readOnly
            />
            <ChevronDown className="text-gray-400" />
          </div>
          {isDropdownOpen && (
            <div className="absolute z-10 w-full mt-1 bg-secondary border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
              <div className="sticky top-0 bg-secondary p-2 border-b border-gray-200">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full py-2 pl-8 pr-4 text-sm border bg-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-primary50"
                    placeholder="Search banks..."
                  />
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                </div>
              </div>
              {filteredBanks.map((bank: Bank) => (
                <div
                  key={bank.id}
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => {
                    setSelectedBank(bank);
                    setFormData((prev) => ({
                      ...prev,
                      bankName: bank?.bankname,
                    }));
                    setIsDropdownOpen(false);
                    setSearchTerm("");
                  }}
                >
                  {bank.bankname}
                </div>
              ))}
              {filteredBanks.length === 0 && (
                <div className="px-4 py-2 text-gray-500">No banks found</div>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="bankAccount" className="text-sm font-medium">
            Bank Account
          </label>
          <input
            type="text"
            id="bankAccount"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter bank account"
            name="bankAccount"
            value={formData.bankAccount}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Adding..." : "Add Agent"}
        </button>
      </form>
    </div>
  );
};

export default AddAgent;
