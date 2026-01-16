import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import toast from "react-hot-toast";
import { Bank, BankResponse, Cities, CitiesResponse,States, WardResponse, Wards,StatesResponse } from "@/services/admin/agents/types";

import { agentManagementApis } from "@/services/agent";
import { sharedApis } from "@/services/shared";
import { UserModel, valueChainData } from "@/services/shared/type";

const AddCooperative = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [stateSearchTerm, setStateSearchTerm] = useState("");
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
   const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
      
    const [isWardDropdownOpen, setIsWardDropdownOpen] = useState(false);
    
  const [selectedState, setSelectedState] = useState<States>();
 const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  
  const [wards, setWards] = useState<Wards[]>([]);
  const [selectedLga, setSelectedLga] = useState<Cities>();
   const [selectedWard, setSelectedWard] = useState<Wards>();
 const [wardSearchTerm, setWardSearchTerm] = useState("");
  
  const [lgaSearchTerm, setLgaSearchTerm] = useState("");
 const [selectedGender, setSelectedGender] = useState("");
 const [selectedCategory, setSelectedCategory] = useState<string>("");
   const [selectedValueChains, setSelectedValueChains] = useState<string[]>([]);
   const [selectedItems, setSelectedItems] = useState<Record<string, string[]>>({});
 
  const [selectedAlias, setSelectedAlias] = useState("");
 
  const [formData, setFormData] = useState<UserModel>({
     phoneNumber: "",
        dateOfBirth: "",
     farmerCategory: "",
     isActive: true,
     yearsInAgric: 0,
     shouldVerifyNin: false,
    userType: "Cooperative",  
     valueChainDto: [{ valueChainType: "", items: [""] }],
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
            const response: WardResponse = await sharedApis.getWards(Number(selectedLga?.lgaId));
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
  const filteredBanks = banks?.length
    ? banks.filter((bank: Bank) =>
      bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())
    )
    : [];
  const getCities = async () => {
    try {
      const response: CitiesResponse = await sharedApis.getCities(Number(selectedState?.stateId));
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
    const handleGenderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const gender = e.target.value;
      setSelectedGender(gender);
      setFormData((prev) => ({
        ...prev,
        gender,
      }));
    };
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,

    };

    e.preventDefault();
    setIsLoading(true);
    try {
      const valueChainDto = selectedValueChains.map(type => ({
            valueChainType: type,
            items: selectedItems[type] || [],
          }));
        const payload: UserModel = { ...formData, valueChainDto };
      
      const response = await agentManagementApis.createCooperative(params, payload);

      toast.success(response?.message);
      navigate(
        `/agent/cooperative-management`
      );
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

 
  // const handleLgaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   const lga = e.target.value;
  //   setSelectedLga(lga);
  //   setFormData((prev) => ({
  //     ...prev,
  //     lga,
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
   const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSelectedValueChains([]);
    setSelectedItems({});
    setFormData(prev => ({ ...prev, farmerCategory: category, valueChainDto: [] }));
  };

  const handleValueChainToggle = (type: string) => {
    const updated = selectedValueChains.includes(type)
      ? selectedValueChains.filter(v => v !== type)
      : [...selectedValueChains, type];
    setSelectedValueChains(updated);
  };
  const handleItemToggle = (valueChainType: string, item: string) => {
    const currentItems = selectedItems[valueChainType] || [];
    const updatedItems = currentItems.includes(item)
      ? currentItems.filter(i => i !== item)
      : [...currentItems, item];

    setSelectedItems(prev => ({ ...prev, [valueChainType]: updatedItems }));
  };
     const currentCategory = valueChainData.find(
      c => c.FarmerCategory === selectedCategory
    );
  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      <div className="flex bg-white rounded-lg p-4 gap-2 flex-col">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <h1 className="lg:text-2xl font-semibold text-[24px]">Add Cooperative</h1>
        <form
          className="flex flex-col gap-4 p-6 bg-white"
          onSubmit={handleSubmit}
        >
          {/* Farmer Category */}
          <div>
            <label className="block text-sm font-medium mb-2">Farmer Category</label>
            <div className="flex gap-4">
              {["Production", "Processing", "Both"].map(category => (
                <label key={category} className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="farmerCategory"
                    checked={selectedCategory === category}
                    onChange={() => handleCategoryChange(category)}
                  />
                  <span>{category}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Value Chain Section */}
          {selectedCategory && (
            <div>
              <h3 className="font-semibold text-lg mb-2">Select Value Chain Type(s)</h3>
              {currentCategory?.ValueChainType?.map(vc => (
                <div key={vc.name} className="mb-4 border p-3 rounded-lg">
                  <label className="flex items-center space-x-2 font-medium">
                    <input
                      type="checkbox"
                      checked={selectedValueChains.includes(vc.name)}
                      onChange={() => handleValueChainToggle(vc.name)}
                    />
                    <span>{vc.name}</span>
                  </label>

                  {/* Items under each value chain */}
                  {selectedValueChains.includes(vc.name) && (
                    <div className="ml-6 mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                      {vc.FarmerValueChainItem.map(item => (
                        <label key={item.name} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={selectedItems[vc.name]?.includes(item.name) || false}
                            onChange={() => handleItemToggle(vc.name, item.name)}
                          />
                          <span>{item.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

        
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm font-medium">
              Cooperative Name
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
              <label htmlFor="alias" className="text-sm font-medium">
                Representative Title
              </label>
              <select
                id="alias"
                name="alias"
                value={selectedAlias}
                onChange={handleAliasChange}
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
              Representative First Name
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
              Representative Middle Name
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
              Representative Last Name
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
            <label htmlFor="userType" className="text-sm font-medium">
              Date of Birth
            </label>
            <input
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="w-full border rounded p-2"
              />
          </div>
           <div className="flex flex-col gap-2">
                        <label htmlFor="gender" className="text-sm font-medium">
                          Select Representative Gender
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
                      value={selectedState?.state ? selectedState.state : ""}
        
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
                  <label htmlFor="lga" className="block text-sm font-medium text-primary50 mb-1">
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
                      value={selectedWard?.name ? selectedWard.name : ""}
        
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
            {isLoading ? "Adding..." : "Add Cooperative"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddCooperative;
