import agentApis from "@/services/admin/agents/agentApis";
import { Bank, BankResponse, Cities, CitiesResponse,States, WardResponse, Wards,StatesResponse } from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {  useNavigate, useSearchParams } from "react-router-dom";

const ProfileUpdate = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchParams] = useSearchParams();
  const farmer = searchParams.get("farmer");
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
    const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
    
  const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedState, setSelectedState] = useState(0);
  const [selectedLga, setSelectedLga] = useState(0);
   const [selectedWard, setSelectedWard] = useState(0);
  const [stateSearchTerm, setStateSearchTerm] = useState("");
const [wardSearchTerm, setWardSearchTerm] = useState("");
  
  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
  const [selectedAlias, setSelectedAlias] = useState("");
const [accountDetails, setAccountDetails] = useState<any>(null);
  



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
    ward: ""
  });
  useEffect(() => {
  const fetchUserData = async () => {
    try {
      const params = {
             userId: farmer as string
           };
           const response = await sharedApis.userProfile(params);
            const data = response.data;
            console.log('profile', response);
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
        alias: data.alias,
        ward: data.ward || ""
      });

      setSelectedAlias(data.alias || "");
      setSelectedState(data.state || ""); // assuming iso2 saved
      setSelectedLga(data.city || "");
       setSelectedWard(data.ward || "");
    } catch (error) {
      console.error("Failed to load user profile", error);
    }
  };

  fetchUserData();
}, []);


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
      const response: WardResponse = await sharedApis.getWards(selectedLga);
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
      const response: CitiesResponse = await sharedApis.getCities(selectedState);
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
  //fetch banks
  const getBanks = async () => {
    try {
      const response: BankResponse = await sharedApis.getBanks();
      setBanks(response.data);
    } catch (error: any) {
      toast.error(error.response.data?.message || "Error fetching banks:");
      console.error(error);

    }
  };

  useEffect(() => {
    getBanks();
  }, []);

  const filteredBanks = banks?.length
    ? banks.filter((bank: Bank) =>
      bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())
    )
    : [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {

    const params = {
      userId: farmer,
      env: import.meta.env.VITE_ENV,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await agentApis.updateUserProfile(params, formData);

      toast.success(response?.message);
      navigate(-1);
      //navigate("/agent/cooperative-management");
    } catch (error: any) {
      toast.error(error.response.data?.message || "Could not update profile:");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };


  // const handleLgaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   const city = e.target.value;
  //   setSelectedLga(city);
  //   setFormData((prev) => ({
  //     ...prev,
  //     city,
  //   }));
  // };
  const handleAliasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const alias = e.target.value;
    setSelectedAlias(alias);
    setFormData((prev) => ({
      ...prev,
      alias,
    }));
  };

    const getUserWallet = async () => {
    try {
  const params = {
        
        env: import.meta.env.VITE_ENV,
        userId : farmer as string,
        businessCode: ''
      };
      const response = await sharedApis.getUserWallet(params);
      setAccountDetails(response.data.data);
      console.log('account details',accountDetails);
    } catch (error) {
      console.error("Error fetching account details:", error);
    }
  };

  useEffect(() => {
    getUserWallet();
  }, []);
  return (
    <div className="flex flex-col gap-4 p-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div>
           <h1 className="lg:text-2xl font-semibold text-[24px]">Account Details</h1>
        

{/* <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Available Balance:</span>{" "}
            {accountDetails?.availableBalance}
          </p> */}
          <p className="text-[#222222] text-[14px] font-medium">
            <span className="font-semibold">Bank Name:</span>{" "}
            {accountDetails?.virtualAccount?.bankName}
          </p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">  Account Number: </span>{" "}
            {accountDetails?.virtualAccount?.accountNumber}</p>
          <p className="text-[#222222] text-[14px] font-medium">

            <span className="font-semibold">    Account Name:  </span>{" "}

            {accountDetails?.name}</p>

       
      </div>
      <h1 className="text-2xl font-bold">Update Profile</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white" onSubmit={handleSubmit}
      >   <div className="flex flex-col gap-2">
          <label htmlFor="alias" className="text-sm font-medium">
            Alias
          </label>
          <select
            id="alias"
            name="alias"
            value={selectedAlias}
            onChange={handleAliasChange}
            required
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="">Select a Alias</option>
            {["Mr", "Mrs", "Miss"].map((aka) => (
              <option key={aka} value={aka}>
                {aka}
              </option>
            ))}
          </select>

        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="firstName" className="text-sm font-medium">
            First Name
          </label>
          <input
            type="text"
            id="firstName"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter first name as it appears on your NIN"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="middleName" className="text-sm font-medium">
            Middle Name
          </label>
          <input
            type="text"
            id="middleName"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter middle name as it appears on your NIN"
            name="middleName"
            value={formData.middleName}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lastName" className="text-sm font-medium">
            Last Name
          </label>
          <input
            type="text"
            id="lastName"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter last name as it appears on your NIN"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="phoneNumber" className="text-sm font-medium">
            Phone Number
          </label>
          <input
            type="tel"
            id="phoneNumber"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter phone number"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="dob" className="text-sm font-medium">
            Date of Birth
          </label>
          <input
            type="date"
            id="dob"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter date of birth"
            name="dob"
            value={formData.dob ? new Date(formData.dob).toISOString().split("T")[0] : ""}
            onChange={handleChange}
          />
        </div>
        <div className="relative">
          <label htmlFor="state" className="block text-sm font-medium text-primary50 mb-1">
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
              value={selectedState ? selectedState : ""}

              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${stateSearchTerm ? "text-gray-800" : "text-gray-500"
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
                    setSelectedState(st.stateId);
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
          <label htmlFor="city" className="block text-sm font-medium text-primary50 mb-1">
            Select Lga
          </label>
          <div
            className="flex items-center justify-between border p-2 border-gray-300 rounded-md cursor-pointer"
            onClick={() => setIsLgaDropdownOpen(!isLgaDropdownOpen)}
          >
            <input
              type="text"
              id="city"
              name="city"
              value={selectedLga ? selectedLga : ""}

              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${stateSearchTerm ? "text-gray-800" : "text-gray-500"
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
                    setSelectedLga(lga.lgaId);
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
          <label htmlFor="ward" className="block text-sm font-medium text-primary50 mb-1">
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
              value={selectedWard ? selectedWard : ""}

              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${stateSearchTerm ? "text-gray-800" : "text-gray-500"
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
                    setSelectedWard(wd.wardId);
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
          <label htmlFor="address" className="text-sm font-medium">
            Location
          </label>
          <input
            type="text"
            id="address"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter location"
            name="address"
            value={formData.address}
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
              className={`w-full py-2 text-primary font-bold bg-transparent focus:outline-none ${searchTerm ? "text-gray-800" : "text-gray-500"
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
                    setFormData((prev) => ({ ...prev, bankName: bank?.bankname }));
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


        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Adding..." : "Update Profile"}
        </button>
      </form>
    </div>
  );
};

export default ProfileUpdate;
