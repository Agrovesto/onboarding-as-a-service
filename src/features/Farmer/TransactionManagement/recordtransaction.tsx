import { MarketDataLog } from "@/services/agent/type";
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { agentManagementApis } from "@/services/agent";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import {
  Cities,
  CitiesResponse,
  States,
  StatesResponse,
} from "@/services/admin/agents/types";
import { sharedApis } from "@/services/shared";

const RecordTransaction = () => {
  const [formData, setFormData] = useState<MarketDataLog>({
    transactionActualDate: new Date().toISOString().slice(0, 16),
    collectionOfficerId: "",
    marketName: "",
    marketLocation: "",
    marketState: "",
    marketLga: "",
    cropSold: "",
    quantityBroughtToMarket: 0,
    quantitySoldToday: 0,
    unitType: 0,
    cropPricePerUnitSold: 0,
    totalPriceSold: 0,
    intendedPriceToSellPerUnit: 0,
    isCropTransportedToMarket: false,
    meansOfTransport: "",
    transportCost: 0,
    isCropPackaged: false,
    packagingType: "",
    costOfPackagingMaterial: 0,
    otherCost: 0,
    modeOfPayment: "",
    totalTimeSpentInMarket: 0,
    supervisorId: "",
    marketDay: "",
    soldCropUnitType: 0,
    priceOfLowestUnit: 0,
    lowestUnitQuntity: 0,
    soldCropUnitTypeName: "",
  });

  const [transactions, setTransactions] = useState<MarketDataLog[]>([]);
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");
  const [selectedType, setSelectedType] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [salesSelectedType, setSalesSelectedType] = useState(0);
  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [states, setStates] = useState<States[]>([]);
  const [cities, setCities] = useState<Cities[]>([]);
  const [selectedState, setSelectedState] = useState<States>();
  const [selectedLga, setSelectedLga] = useState<Cities>();
  const [stateSearchTerm, setStateSearchTerm] = useState("");

  const [isLgaDropdownOpen, setIsLgaDropdownOpen] = useState(false);
  const [lgaSearchTerm, setLgaSearchTerm] = useState("");

  const navigate = useNavigate();

  const businessCode = useSelector(selectBusinessCode);
  const [searchParams] = useSearchParams();
  const farmerId = searchParams.get("farmerId");
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, type, value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      //[name]: name.includes("quantity") || name.includes("price") ? Number(value) : value,
      [name]: type === "checkbox" ? checked : value,
    }));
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
    getStates();
  }, []);
  const filteredStates = states?.length
    ? states.filter((state: States) =>
        state.state.toLowerCase().includes(stateSearchTerm.toLowerCase())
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
  const filteredLgas = cities?.length
    ? cities.filter((lga: Cities) =>
        lga.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())
      )
    : [];
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedDay || !selectedPaymentMethod) {
      return toast.error("Please complete all required selections");
    }

    const newTransaction = {
      ...formData,
      marketDay: selectedDay,
      paymentMethod: selectedPaymentMethod,
      transactionType: selectedType,
    };

    setTransactions((prev) => [...prev, newTransaction]);

    if (hasMore) {
      toast.success("Crop added. You can add another.");
      setFormData({
        transactionActualDate: new Date().toISOString().slice(0, 16),
        collectionOfficerId: "",
        marketName: "",
        marketLocation: "",
        marketState: "",
        marketLga: "",
        cropSold: "",
        quantityBroughtToMarket: 0,
        quantitySoldToday: 0,
        unitType: 0,
        cropPricePerUnitSold: 0,
        totalPriceSold: 0,
        intendedPriceToSellPerUnit: 0,
        isCropTransportedToMarket: false,
        meansOfTransport: "",
        transportCost: 0,
        isCropPackaged: false,
        packagingType: "",
        costOfPackagingMaterial: 0,
        otherCost: 0,
        modeOfPayment: "",
        totalTimeSpentInMarket: 0,
        supervisorId: "",
        marketDay: "",
        soldCropUnitType: 0,
        priceOfLowestUnit: 0,
        lowestUnitQuntity: 0,
        soldCropUnitTypeName: "",
      });
      return;
    }

    await submitAllTransactions([...transactions, newTransaction]);
  };

  const submitAllTransactions = async (data: MarketDataLog[]) => {
    if (isLoading) return;
    const params = {
      businessCode: businessCode,
      farmerId: Number(farmerId),
    };
    try {
      setIsLoading(true);
      const response = await agentManagementApis.logTransaction(params, data); // Assumes API accepts MarketDataLog[]
      toast.success(response?.message || "Transactions submitted successfully");
      navigate("/farmer/market-record");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Submission failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const marketDay = e.target.value;
    setSelectedDay(marketDay);
    setFormData((prev) => ({
      ...prev,
      marketDay,
    }));
  };

  const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const unitType = Number(e.target.value);
    setSelectedType(unitType);
    setFormData((prev) => ({
      ...prev,
      unitType,
    }));
  };

  const handleSalesUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const soldCropUnitType = Number(e.target.value);
    setSalesSelectedType(soldCropUnitType);
    setFormData((prev) => ({
      ...prev,
      soldCropUnitType,
    }));
  };

  const handlePaymentMethodChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const modeOfPayment = e.target.value;
    setSelectedPaymentMethod(modeOfPayment);
    setFormData((prev) => ({
      ...prev,
      modeOfPayment,
    }));
  };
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
        <h1 className="lg:text-2xl font-semibold text-[24px]">
          Market Sales Form
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Form Fields */}
          {/* Market Day, Collection Date */}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="transactionActualDate"
                className="text-sm font-medium"
              >
                Transaction Date
              </label>
              <input
                type="datetime-local"
                name="transactionActualDate"
                value={formData.transactionActualDate}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="marketDay" className="text-sm font-medium">
                Market Day
              </label>
              <select
                id="marketDay"
                name="marketDay"
                value={formData.marketDay}
                onChange={handleDayChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="">Select a day</option>
                {[
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ].map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="marketName" className="text-sm font-medium">
                Market Name
              </label>
              <input
                type="text"
                name="marketName"
                value={formData.marketName}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          {/* Market Details*/}
          <div className="grid grid-cols-3 gap-4">
            <div className="relative">
              <label
                htmlFor="marketState"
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
                  id="marketState"
                  name="marketState"
                  value={selectedState?.state ? selectedState.state : ""}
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
                    <div className="px-4 py-2 text-gray-500">
                      No state found
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <label
                htmlFor="marketLga"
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
                  id="marketLga"
                  name="marketLga"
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
              <label htmlFor="marketLocation" className="text-sm font-medium">
                Market Location
              </label>
              <input
                type="text"
                name="marketLocation"
                value={formData.marketLocation}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          {/* Sales Details*/}
          <div className="flex flex-col gap-2">
            <label htmlFor="cropSold" className="text-sm font-medium">
              Crop Sold
            </label>
            <input
              type="text"
              name="cropSold"
              value={formData.cropSold}
              onChange={handleChange}
              className="w-full border border-gray-300 p-2 rounded"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="quantityBroughtToMarket"
                className="text-sm font-medium"
              >
                Quantity Brought to Market
              </label>{" "}
              <input
                type="number"
                name="quantityBroughtToMarket"
                value={formData.quantityBroughtToMarket}
                onChange={handleChange}
                className="w-full border border-gray-300 p-2 rounded"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="unitType" className="text-sm font-medium">
                Unit Type of Crop Brought To Market
              </label>
              <select
                id="unitType"
                name="unitType"
                value={selectedType}
                onChange={handleUnitChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="">Select unit</option>
                <option value={0}>Bag</option>
                <option value={1}>Mudus</option>
                <option value={2}>Tons</option>
                <option value={3}>Kg</option>
                <option value={4}>Others</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="intendedPriceToSellPerUnit"
                className="text-sm font-medium"
              >
                Intended Price per Unit
              </label>
              <input
                type="number"
                name="intendedPriceToSellPerUnit"
                value={formData.intendedPriceToSellPerUnit}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="soldCropUnitType" className="text-sm font-medium">
                How did you sell your goods today?
              </label>
              <select
                id="soldCropUnitType"
                name="soldCropUnitType"
                value={salesSelectedType}
                onChange={handleSalesUnitChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="">Select unit</option>
                <option value={0}>Bag</option>
                <option value={1}>Mudus</option>
                <option value={2}>Tons</option>
                <option value={3}>Kg</option>
                <option value={4}>Others</option>
              </select>
            </div>
            {formData.unitType !== formData.soldCropUnitType ? (
              <>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="priceOfLowestUnit"
                    className="text-sm font-medium"
                  >
                    Price Per Unit Sold
                  </label>
                  <input
                    type="number"
                    name="priceOfLowestUnit"
                    value={formData.priceOfLowestUnit}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="lowestUnitQuntity"
                    className="text-sm font-medium"
                  >
                    Quantity Sold per Unit Selected
                  </label>
                  <input
                    type="number"
                    name="lowestUnitQuntity"
                    value={formData.lowestUnitQuntity}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="quantitySoldToday"
                    className="text-sm font-medium"
                  >
                    Quantity Sold Today
                  </label>
                  <input
                    type="number"
                    name="quantitySoldToday"
                    value={formData.quantitySoldToday}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="cropPricePerUnitSold"
                    className="text-sm font-medium"
                  >
                    Crop Price per Unit Sold
                  </label>
                  <input
                    type="number"
                    name="cropPricePerUnitSold"
                    value={formData.cropPricePerUnitSold}
                    onChange={handleChange}
                    className="w-full p-2 border border-gray-300 rounded-md"
                  />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="totalPriceSold" className="text-sm font-medium">
                Total Price Sold for this crop
              </label>
              <input
                type="number"
                name="totalPriceSold"
                value={formData.totalPriceSold}
                onChange={handleChange}
                className="w-full border border-gray-300 p-2 rounded"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="modeOfPayment" className="text-sm font-medium">
                Mode Of Payment
              </label>
              <select
                id="modeOfPayment"
                name="modeOfPayment"
                value={formData.modeOfPayment}
                onChange={handlePaymentMethodChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="">Select payment method</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="POS">POS</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="totalTimeSpentInMarket"
                className="text-sm font-medium"
              >
                Time Spent in Market(hrs)
              </label>
              <input
                type="number"
                name="totalTimeSpentInMarket"
                value={formData.totalTimeSpentInMarket}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          {/* Transportation Details*/}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">
                Is Crop Transported?
              </label>
              <input
                type="checkbox"
                name="isCropTransportedToMarket"
                checked={formData.isCropTransportedToMarket}
                onChange={handleChange}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="meansOfTransport" className="text-sm font-medium">
                Means of Transport
              </label>
              <input
                type="text"
                name="meansOfTransport"
                value={formData.meansOfTransport}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="transportCost" className="text-sm font-medium">
                Transport Cost
              </label>
              <input
                type="number"
                name="transportCost"
                value={formData.transportCost}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          {/* Packaging Details*/}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Is Crop Packaged?</label>

              <input
                type="checkbox"
                id="isCropPackaged"
                name="isCropPackaged"
                checked={formData.isCropPackaged}
                onChange={handleChange}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="packagingType" className="text-sm font-medium">
                Packaging Type
              </label>
              <input
                type="text"
                name="packagingType"
                value={formData.packagingType}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="costOfPackagingMaterial"
                className="text-sm font-medium"
              >
                Cost of Packaging
              </label>
              <input
                type="number"
                name="costOfPackagingMaterial"
                value={formData.costOfPackagingMaterial}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="otherCost" className="text-sm font-medium">
              Other Cost
            </label>
            <input
              type="number"
              name="otherCost"
              value={formData.otherCost}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          {/* Prompt to Add More */}
          <div className="mt-4">
            <label className="block text-sm font-medium mb-1">
              Do you have another crop you sold today?
            </label>
            <select
              value={hasMore ? "yes" : "no"}
              onChange={(e) => setHasMore(e.target.value === "yes")}
              className="w-full border border-gray-300 p-2 rounded"
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </div>

          {/* Submit */}
          <div className="pt-4">
            <button
              type="submit"
              className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 disabled:opacity-50"
              disabled={isLoading}
            >
              {hasMore
                ? "Add Another Crop"
                : isLoading
                ? "Submitting..."
                : "Submit All"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecordTransaction;
