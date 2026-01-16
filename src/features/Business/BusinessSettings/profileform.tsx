import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, ChevronDown } from "lucide-react";

import { selectBusinessCode } from "@/states/slices/businessReducer";
import settingsApis from "@/services/admin/settings/settingsApi";
import { sharedApis } from "@/services/shared";
import {
  Bank,
  BankResponse,
  States,
  StatesResponse,
  Cities,
  CitiesResponse,
} from "@/services/admin/agents/types";

const UpdateProfile = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [isLoading, setIsLoading] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [states, setStates] = useState<States[]>([]);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [selectedState, setSelectedState] = useState<number | "">("");
  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [cities, setCities] = useState<Cities[]>([]);
  const [selectedLga, setSelectedLga] = useState("");
  const [selectedAlias, setSelectedAlias] = useState("");

  const [formData, setFormData] = useState({
    bankAccount: "",
    firstName: "",
    lastName: "",
    middleName: "",
    bankName: "",
    phoneNumber: "",
    bvn: "",
    dob: "",
    nin: "",
    address: "",
    state: "",
    city: "",
    alias: "",
  });

  // Fetch user profile
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data } = await sharedApis.userProfile({ userId: "" });
        setFormData({
          bankAccount: data.bankAccount || "",
          firstName: data.firstName || "",
          middleName: data.middleName || "",
          lastName: data.lastName || "",
          phoneNumber: data.phoneNumber || "",
          dob: data.dob || "",
          state: data.state || "",
          city: data.city || "",
          address: data.address || "",
          bvn: data.bvn || "",
          nin: data.nin || "",
          bankName: data.bankName || "",
          alias: data.alias || "",
        });

        setSelectedAlias(data.alias || "");
        setSelectedState(data.stateIso2 || "");
        setSelectedLga(data.city || "");
      } catch (err) {
        console.error("Failed to load user profile", err);
      }
    };
    fetchUserData();
  }, []);

  // Fetch banks and states
  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const response: BankResponse = await sharedApis.getBanks();
        setBanks(response.data);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchStates = async () => {
      try {
        const response: StatesResponse = await sharedApis.getStates();
        setStates(response.data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchBanks();
    fetchStates();
  }, []);

  // Fetch cities when state changes
  useEffect(() => {
    if (!selectedState) return;
    const fetchCities = async () => {
      try {
        const response: CitiesResponse = await sharedApis.getCities(
          selectedState
        );
        setCities(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCities();
  }, [selectedState]);

  const filteredBanks = banks.filter((bank) =>
    bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredStates = states.filter((state) =>
    state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAliasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const alias = e.target.value;
    setSelectedAlias(alias);
    setFormData((prev) => ({ ...prev, alias }));
  };

  const handleLgaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const city = e.target.value;
    setSelectedLga(city);
    setFormData((prev) => ({ ...prev, city }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await settingsApis.updateBusinessProfile(
        { businessCode, env: import.meta.env.VITE_ENV },
        formData
      );
      toast.success(response?.message);
      navigate("/business");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Unable to submit data");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 mb-6"
      >
        <ArrowLeft size={18} /> Back
      </button>

      {/* Page Header */}
      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        Update Profile
      </h1>

      {/* Form Card */}
      <div className="bg-white shadow-md rounded-lg p-6 space-y-6">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Alias */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="alias"
              className="text-sm font-medium text-gray-700"
            >
              Alias
            </label>
            <select
              id="alias"
              name="alias"
              value={selectedAlias}
              onChange={handleAliasChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Select Alias</option>
              {["Mr", "Mrs", "Miss"].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* First Name */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="firstName"
              className="text-sm font-medium text-gray-700"
            >
              First Name
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Enter first name"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Middle Name */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="middleName"
              className="text-sm font-medium text-gray-700"
            >
              Middle Name
            </label>
            <input
              type="text"
              id="middleName"
              name="middleName"
              value={formData.middleName}
              onChange={handleChange}
              placeholder="Enter middle name"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Last Name */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="lastName"
              className="text-sm font-medium text-gray-700"
            >
              Last Name
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Enter last name"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Phone Number */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="phoneNumber"
              className="text-sm font-medium text-gray-700"
            >
              Phone Number
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              placeholder="Enter phone number"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Date of Birth */}
          <div className="flex flex-col gap-2">
            <label htmlFor="dob" className="text-sm font-medium text-gray-700">
              Date of Birth
            </label>
            <input
              type="date"
              id="dob"
              name="dob"
              value={
                formData.dob
                  ? new Date(formData.dob).toISOString().split("T")[0]
                  : ""
              }
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* State */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              State
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsStateDropdownOpen(!isStateDropdownOpen)}
            >
              <input
                type="text"
                value={
                  states.find((s) => s.stateId === selectedState)?.state || ""
                }
                placeholder="Select state"
                readOnly
                className="w-full bg-transparent focus:outline-none"
              />
              <ChevronDown className="text-gray-400" />
            </div>
            {isStateDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <input
                  type="text"
                  placeholder="Search state..."
                  value={stateSearchTerm}
                  onChange={(e) => setStateSearchTerm(e.target.value)}
                  className="w-full p-2 border-b border-gray-200"
                />
                {filteredStates.map((s) => (
                  <div
                    key={s.stateId}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedState(s.stateId);
                      setFormData((prev) => ({ ...prev, state: s.state }));
                      setIsStateDropdownOpen(false);
                      setStateSearchTerm("");
                    }}
                  >
                    {s.state}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* City */}
          <div className="flex flex-col gap-2">
            <label htmlFor="city" className="text-sm font-medium text-gray-700">
              City / LGA
            </label>
            <select
              id="city"
              name="city"
              value={selectedLga}
              onChange={handleLgaChange}
              disabled={!selectedState}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Select LGA</option>
              {cities.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          {/* Address */}
          <div className="flex flex-col gap-2 md:col-span-2">
            <label
              htmlFor="address"
              className="text-sm font-medium text-gray-700"
            >
              Address
            </label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Enter your location"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* BVN */}
          <div className="flex flex-col gap-2">
            <label htmlFor="bvn" className="text-sm font-medium text-gray-700">
              BVN
            </label>
            <input
              type="text"
              id="bvn"
              name="bvn"
              value={formData.bvn}
              onChange={handleChange}
              placeholder="Enter 11-digit BVN"
              pattern="\d{11}"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* NIN */}
          <div className="flex flex-col gap-2">
            <label htmlFor="nin" className="text-sm font-medium text-gray-700">
              NIN
            </label>
            <input
              type="text"
              id="nin"
              name="nin"
              value={formData.nin}
              onChange={handleChange}
              placeholder="Enter 11-digit NIN"
              pattern="\d{11}"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Bank Account */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="bankAccount"
              className="text-sm font-medium text-gray-700"
            >
              Bank Account
            </label>
            <input
              type="text"
              id="bankAccount"
              name="bankAccount"
              value={formData.bankAccount}
              onChange={handleChange}
              placeholder="Enter bank account number"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Bank Selection */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bank
            </label>
            <div
              className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <input
                type="text"
                value={selectedBank?.bankname || ""}
                placeholder="Select bank"
                readOnly
                className="w-full bg-transparent focus:outline-none"
              />
              <ChevronDown className="text-gray-400" />
            </div>
            {isDropdownOpen && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                <input
                  type="text"
                  placeholder="Search banks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-2 border-b border-gray-200"
                />
                {filteredBanks.map((bank) => (
                  <div
                    key={bank.id}
                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setSelectedBank(bank);
                      setFormData((prev) => ({
                        ...prev,
                        bankName: bank.bankname,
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

          {/* Submit */}
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-2 px-4 rounded-md text-white font-semibold transition ${
                isLoading
                  ? "bg-green-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {isLoading ? "Updating..." : "Update Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateProfile;
