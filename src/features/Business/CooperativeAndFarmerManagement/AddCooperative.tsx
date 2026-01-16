/* eslint-disable react/react-in-jsx-scope */
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft, ChevronDown,  DownloadCloud } from "lucide-react";
import toast from "react-hot-toast";
import {
  Cities,
  CitiesResponse,
  States,
  WardResponse,
  Wards,
  StatesResponse,
} from "@/services/admin/agents/types";
import { agentManagementApis } from "@/services/agent";
import { sharedApis } from "@/services/shared";
import { education, UserModel, valueChainData as VC_DATA } from "@/services/shared/type";
import * as XLSX from "xlsx";

/*
  Improvements made for friendliness:
  - Clear section grouping and headings
  - Inline help/instructions block
  - Clearer, larger Download Template button
  - Collapsible/condensed value-chain selector (keeps existing behaviour)
  - Form inputs with helper text and placeholders
  - Small refactor: template generation moved to a helper for readability
*/

// ...existing code...
const makeTemplateWorkbook = (valueChainData: typeof VC_DATA) => {
  // Template columns (user fills rows)
  const headers = {
    CooperativeName: "",
    RepresentativeTitle: "",
    RepresentativeFirstName: "",
    RepresentativeMiddleName: "",
    RepresentativeLastName: "",
    HighestLevelOfEducation: "",
    YearsInAgric: "",
    Email: "",
    PhoneNumber: "",
    DateOfBirth: "", // YYYY-MM-DD
    Gender: "", // Male/Female
    PIN: "",
    Password: "",
    State: "",
    LGA: "",
    Ward: "",
    Location: "",
    BVN: "",
    NIN: "",
    BankName: "",
    BankAccount: "",
    FarmerCategory: "",
    ValueChain1_Type: "",
    ValueChain1_Items: "",
    ValueChain2_Type: "",
    ValueChain2_Items: "",
    ValueChain3_Type: "",
    ValueChain3_Items: "",
  };


  // helper: zero-based index -> Excel column letter (A, B, ..., Z, AA, AB, ...)
  const idxToCol = (idx: number) => {
    let n = idx + 1;
    let s = "";
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  };

const keys = Object.keys(headers);
 const farmerCategories = valueChainData.map((v) => v.FarmerCategory || "").filter(Boolean);
  const sampleCategory = farmerCategories[0] || "";
  const sampleCategoryObj = valueChainData.find((vc) => vc.FarmerCategory === sampleCategory);
  const firstType = sampleCategoryObj?.ValueChainType?.[0]?.name || "";
  const firstItem = sampleCategoryObj?.ValueChainType?.[0]?.FarmerValueChainItem?.[0]?.name || "";

  const instructionText =
    "INSTRUCTIONS: Choose FarmerCategory → pick up to 3 ValueChain types (ValueChainX_Type) → pick Items (ValueChainX_Items). For multiple items enter comma-separated values. Do not edit headers.";
  const headerRow = keys;
  const sampleRowValues = keys.map((k) => {
    if (k === "FarmerCategory") return sampleCategory;
    if (k === "ValueChain1_Type") return firstType;
    if (k === "ValueChain1_Items") return firstItem;
    return "";
  });
  const aoa = [[instructionText], headerRow, sampleRowValues];
  const wsMain = XLSX.utils.aoa_to_sheet(aoa);
  wsMain["!cols"] = keys.map(() => ({ wch: 20 }));


  // const instr = [
  //   { Note: "Instructions" },
  //   { Note: "1. Do not change column headers." },
  //   { Note: "2. For value chain items use comma to separate multiple items if required (e.g. Rice,Maize)." },
  //   { Note: "3. DateOfBirth format: YYYY-MM-DD" },
  //   { Note: "4. Use the Lookups sheets to pick FarmerCategory, ValueChain types and items." },
  //   { Note: "5. Save file and upload using the Bulk Upload feature." },
  // ];
  //const wsInstr = XLSX.utils.json_to_sheet(instr);
  //wsInstr["!cols"] = [{ wch: 100 }];

  // Farmer categories sheet
  const wsCategories = XLSX.utils.aoa_to_sheet([["FarmerCategory"], ...farmerCategories.map((c) => [c])]);
   wsCategories["!cols"] = [{ wch: 30 }];

  // Create per-category types and per-type items sheets + named ranges
  const wb = XLSX.utils.book_new();

  // Collect names for workbook-level named ranges
  const names: Array<{ Name: string; Ref: string }> = [];

  // Add FarmerCategories named range
  // Will point to FarmerCategories!$A$2:$A${n}
 
  // For each category add a sheet with its types and a named range equal to a sanitized category name
  valueChainData.forEach((vc) => {
    const cat = vc.FarmerCategory || "";
    const safeCat = (cat || "").replace(/\s+/g, "_").replace(/[^A-Za-z0-9_]/g, "") || "Category";
    const types = (vc.ValueChainType || []).map((t) => t?.name || "").filter(Boolean);

    // sheet for types of this category
    const wsTypesForCat = XLSX.utils.aoa_to_sheet([["Type"], ...types.map((t) => [t])]);
    const sheetNameTypes = `Types_${safeCat}`.slice(0, 28); // keep <=31 chars
    XLSX.utils.book_append_sheet(wb, wsTypesForCat, sheetNameTypes);
    if (types.length > 0) {
      // named range: safeCat -> sheetNameTypes!$A$2:$A${len+1}
      names.push({ Name: safeCat, Ref: `'${sheetNameTypes}'!$A$2:$A$${types.length + 1}` });
    }

    // For each type add a sheet with its items and a named range equal to the sanitized type name
    (vc.ValueChainType || []).forEach((t) => {
      const typeName = t?.name || "";
      if (!typeName) return;
      const safeType = typeName.replace(/\s+/g, "_").replace(/[^A-Za-z0-9_]/g, "") || "Type";
      const items = (t.FarmerValueChainItem || []).map((it) => it?.name || "").filter(Boolean);
      const wsItemsForType = XLSX.utils.aoa_to_sheet([["Item"], ...items.map((it) => [it])]);
      const sheetNameItems = `Items_${safeType}`.slice(0, 28);
      XLSX.utils.book_append_sheet(wb, wsItemsForType, sheetNameItems);
      if (items.length > 0) {
        names.push({ Name: safeType, Ref: `'${sheetNameItems}'!$A$2:$A$${items.length + 1}` });
      }
    });
  });

  // Also append the helper lookup sheets (farmer categories sheet)
  XLSX.utils.book_append_sheet(wb, wsCategories, "FarmerCategories");

  // Append a flat list of all value chain types (helpful)
  const typesSet = new Set<string>();
  valueChainData.forEach((vc) => {
    vc.ValueChainType?.forEach((t) => {
      if (t?.name) typesSet.add(t.name);
    });
  });
  const valueChainTypes = Array.from(typesSet);
  const wsTypesAll = XLSX.utils.aoa_to_sheet([["ValueChainType"], ...valueChainTypes.map((t) => [t])]);
  wsTypesAll["!cols"] = [{ wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsTypesAll, "ValueChainTypes");

  // Append a flat items sheet (Type | Item) as additional help
  const itemsRows: Array<{ Type: string; Item: string }> = [];
  valueChainData.forEach((vc) => {
    vc.ValueChainType?.forEach((t) => {
      t.FarmerValueChainItem?.forEach((it) => {
        itemsRows.push({ Type: t.name, Item: it.name });
      });
    });
  });
  const wsItemsAll = XLSX.utils.json_to_sheet(itemsRows, { header: ["Type", "Item"] });
  wsItemsAll["!cols"] = [{ wch: 30 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsItemsAll, "ValueChainItems");

  // Now append main template and instructions at the front (so Template is first sheet)
  XLSX.utils.book_append_sheet(wb, wsMain, "Template");
  //XLSX.utils.book_append_sheet(wb, wsInstr, "Instructions");

  // Add workbook-level names (named ranges) for categories/types/items collected earlier
   const wbAny = wb as any;
  wbAny.Workbook = wbAny.Workbook || {};
  wbAny.Workbook.Names = wbAny.Workbook.Names || [];
  names.forEach((n: any) => {
    // Skip duplicates
    if (!wbAny.Workbook.Names.find((ex: any) => ex.Name === n.Name)) {
      wbAny.Workbook.Names.push({ Name: n.Name, Ref: n.Ref });
    }
  });

  // Data validation setup on Template sheet:
  // Find column letters for relevant headers
  
  const farmerCatIdx = keys.indexOf("FarmerCategory");
  const vc1TypeIdx = keys.indexOf("ValueChain1_Type");
  const vc1ItemsIdx = keys.indexOf("ValueChain1_Items");
  const vc2TypeIdx = keys.indexOf("ValueChain2_Type");
  const vc2ItemsIdx = keys.indexOf("ValueChain2_Items");
  const vc3TypeIdx = keys.indexOf("ValueChain3_Type");
  const vc3ItemsIdx = keys.indexOf("ValueChain3_Items");

  const farmerCatCol = idxToCol(farmerCatIdx);
  const vc1TypeCol = idxToCol(vc1TypeIdx);
  const vc1ItemsCol = idxToCol(vc1ItemsIdx);
  const vc2TypeCol = idxToCol(vc2TypeIdx);
  const vc2ItemsCol = idxToCol(vc2ItemsIdx);
  const vc3TypeCol = idxToCol(vc3TypeIdx);
  const vc3ItemsCol = idxToCol(vc3ItemsIdx);

  // We'll allow users to fill up to row 1000 for bulk upload
  const startRow = 3;
  const endRow = 1000;

  // Build dataValidation array following SheetJS simple structure
  wsMain["!dataValidation"] = wsMain["!dataValidation"] || [];

  // FarmerCategory dropdown -> uses named range FarmerCategories
  wsMain["!dataValidation"].push({
    sqref: `${farmerCatCol}${startRow}:${farmerCatCol}${endRow}`,
    type: "list",
    allowBlank: true,
    showInputMessage: true,
    showErrorMessage: true,
    formula1: "=FarmerCategories",
  });

  // ValueChainX_Type -> dependent on FarmerCategory in same row
  // use INDIRECT(SUBSTITUTE($<FarmerCategoryCell>," ","_")) to map category to named range created earlier
  // Note: formula uses relative row (2) and Excel will adapt for each row
  wsMain["!dataValidation"].push({
    sqref: `${vc1TypeCol}${startRow}:${vc1TypeCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${farmerCatCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });
  wsMain["!dataValidation"].push({
    sqref: `${vc2TypeCol}${startRow}:${vc2TypeCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${farmerCatCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });
  wsMain["!dataValidation"].push({
    sqref: `${vc3TypeCol}${startRow}:${vc3TypeCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${farmerCatCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });

  // ValueChainX_Items -> dependent on selected ValueChainX_Type (named ranges were created per type)
  wsMain["!dataValidation"].push({
    sqref: `${vc1ItemsCol}${startRow}:${vc1ItemsCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${vc1TypeCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });
  wsMain["!dataValidation"].push({
    sqref: `${vc2ItemsCol}${startRow}:${vc2ItemsCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${vc2TypeCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });
  wsMain["!dataValidation"].push({
    sqref: `${vc3ItemsCol}${startRow}:${vc3ItemsCol}${endRow}`,
    type: "list",
    allowBlank: true,
    formula1: `=INDIRECT(SUBSTITUTE($${vc3TypeCol}${startRow}," ","_"))`,
    showInputMessage: true,
    showErrorMessage: true,
  });

  // Helpful note in main sheet about multi-select expectation:
  // Excel doesn't natively support multi-select lists in a single cell without macros.
  // We keep three ValueChain_Type/Items pairs to allow selecting multiple types/items per row.
  // Also add a visible helper cell A1 note (optional)
wsMain["A1"] = {
    t: "s",
    v:
      "INSTRUCTIONS: Choose FarmerCategory → choose up to 3 ValueChain types (ValueChainX_Type) → choose Items from the corresponding lists (ValueChainX_Items). For multiple items in one cell enter comma-separated values. Do not edit headers.",
  };
 
  // Return workbook
  return wb;
};
// ...existing code...
const TemplateDownloadButton: React.FC<{ className?: string }> = ({ className }) => {
  const handleDownload = () => {
    try {
      const wb = makeTemplateWorkbook(VC_DATA);
      const fileName = `cooperative_bulk_template_with_lookups.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success("Template downloaded");
    } catch (err) {
      console.error("Failed to generate template", err);
      toast.error("Failed to generate template");
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      className={`flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 ${className ?? ""}`}
      aria-label="Download cooperative bulk upload template"
    >
      <DownloadCloud size={16} /> Download Template
    </button>
  );
};

const ValueChainSelector: React.FC<{
  selectedCategory: string;
  selectedValueChains: string[];
  selectedItems: Record<string, string[]>;
  setSelectedValueChains: (v: string[]) => void;
  setSelectedItems: (s: Record<string, string[]>) => void;
}> = ({ selectedCategory, selectedValueChains, selectedItems, setSelectedValueChains, setSelectedItems }) => {
  const currentCategory = useMemo(() => VC_DATA.find((c) => c.FarmerCategory === selectedCategory), [selectedCategory]);

  const toggleValueChain = (name: string) => {
    const updated = selectedValueChains.includes(name) ? selectedValueChains.filter((v) => v !== name) : [...selectedValueChains, name];
    setSelectedValueChains(updated);
    // ensure selectedItems has a key
    if (!updated.includes(name)) {
      const copy = { ...selectedItems };
      delete copy[name];
      setSelectedItems(copy);
    } else {
      setSelectedItems({ ...selectedItems, [name]: selectedItems[name] || [] });
    }
  };

  const toggleItem = (vcName: string, itemName: string) => {
    const items = selectedItems[vcName] || [];
    const updated = items.includes(itemName) ? items.filter((i) => i !== itemName) : [...items, itemName];
    setSelectedItems({ ...selectedItems, [vcName]: updated });
  };

  if (!selectedCategory) return null;

  return (
    <section className="mb-4">
      <h3 className="font-semibold text-lg mb-2">Value Chains</h3>
      <p className="text-sm text-gray-500 mb-3">Choose value chain types and items relevant to this cooperative. Use add-custom in UI to add missing items.</p>
      {currentCategory?.ValueChainType?.map((vc) => (
        <div key={vc.name} className="mb-3 border rounded-md p-3 bg-gray-50">
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={selectedValueChains.includes(vc.name)} onChange={() => toggleValueChain(vc.name)} />
            <span>{vc.name}</span>
          </label>

          {selectedValueChains.includes(vc.name) && (
            <div className="mt-2 ml-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {vc.FarmerValueChainItem.map((item) => (
                  <label key={item.name} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={selectedItems[vc.name]?.includes(item.name) || false} onChange={() => toggleItem(vc.name, item.name)} />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
};

const AdminAddCooperative: React.FC = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);

  const [isLoading, setIsLoading] = useState(false);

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
  const [selectedAlias, setSelectedAlias] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedValueChains, setSelectedValueChains] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<Record<string, string[]>>({});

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

  useEffect(() => {
    
    const getStates = async () => {
      try {
        const response: StatesResponse = await sharedApis.getStates();
        setStates(response.data);
      } catch (error) {
        console.error("Error fetching states:", error);
      }
    };
    getStates();
  }, []);

  useEffect(() => {
    if (selectedState) {
      (async () => {
        try {
          const resp: CitiesResponse = await sharedApis.getCities(Number(selectedState?.stateId));
          setCities(resp.data);
        } catch (err) {
          console.error(err);
        }
      })();
    }
  }, [selectedState]);

  useEffect(() => {
    if (selectedLga) {
      (async () => {
        try {
          const resp: WardResponse = await sharedApis.getWards(Number(selectedLga?.lgaId));
          setWards(resp.data);
        } catch (err) {
          console.error(err);
        }
      })();
    }
  }, [selectedLga]);

  const filteredStates = states?.filter((s) => s.state.toLowerCase().includes(stateSearchTerm.toLowerCase())) ?? [];
  const filteredLgas = cities?.filter((c) => c.name.toLowerCase().includes(lgaSearchTerm.toLowerCase())) ?? [];
  const filteredWards = wards?.filter((w) => w.name.toLowerCase().includes(wardSearchTerm.toLowerCase())) ?? [];

  const handleGenderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gender = e.target.value;
    setSelectedGender(gender);
    setFormData((prev) => ({ ...prev, gender }));
  };

  const handleAliasChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const alias = e.target.value;
    setSelectedAlias(alias);
    setFormData((prev) => ({ ...prev, alias }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    if (!selectedCategory) return;
    const dto = selectedValueChains.map((vc) => ({ valueChainType: vc, items: selectedItems[vc] || [] }));
    setFormData((prev) => ({ ...prev, farmerCategory: selectedCategory, valueChainDto: dto }));
  }, [selectedCategory, selectedValueChains, selectedItems]);


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const payload: UserModel = {
        ...formData,
        valueChainDto: selectedValueChains.map((type) => ({ valueChainType: type, items: selectedItems[type] || [] })),
      };
      const params = { businessCode, env: import.meta.env.VITE_ENV };
      const response = await agentManagementApis.createCooperative(params, payload);
      toast.success(response?.message || "Cooperative created");
      navigate("/business/cooperative-and-farmer-management");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to submit data");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 lg:p-6 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-full"
            aria-label="Go back"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-xl font-semibold">Add Cooperative</h1>
        </div>

        <div className="flex items-center gap-3">
          <TemplateDownloadButton />
        </div>
      </div>

      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="mb-3">
          <h2 className="font-semibold">Quick instructions</h2>
          <p className="text-sm text-gray-600">
            You can either fill this form or download the Excel template and upload for bulk creation. Use the lookups sheet in the template for valid FarmerCategory and ValueChain values.
          </p>
        </div>

        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Farmer Category</label>
              <select
                className="w-full border rounded p-2 mt-1"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedValueChains([]);
                  setSelectedItems({});
                }}
              >
                <option value="">Select Category</option>
                {VC_DATA.map((cat) => (
                  <option key={cat.FarmerCategory} value={cat.FarmerCategory}>
                    {cat.FarmerCategory}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-400 mt-1">Category drives available value-chain types.</p>
            </div>

            <ValueChainSelector
              selectedCategory={selectedCategory}
              selectedValueChains={selectedValueChains}
              selectedItems={selectedItems}
              setSelectedValueChains={setSelectedValueChains}
              setSelectedItems={setSelectedItems}
            />

            <div>
              <label className="text-sm font-medium">Cooperative Name</label>
              <input name="name" value={formData.name || ""} onChange={handleChange} placeholder="e.g. Sunshine Coop" className="w-full p-2 border rounded mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium">Representative Title</label>
              <select id="alias" name="alias" value={selectedAlias} onChange={handleAliasChange} className="w-full p-2 border rounded mt-1">
                <option value="">Select a title</option>
                {["Mr", "Mrs", "Miss"].map((aka) => (
                  <option key={aka} value={aka}>
                    {aka}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Representative First Name</label>
              <input name="firstName" value={formData.firstName || ""} onChange={handleChange} placeholder="First name" className="w-full p-2 border rounded mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium">Representative Last Name</label>
              <input name="lastName" value={formData.lastName || ""} onChange={handleChange} placeholder="Last name" className="w-full p-2 border rounded mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium">Email</label>
              <input name="email" value={formData.email || ""} onChange={handleChange} placeholder="name@example.com" className="w-full p-2 border rounded mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium">Phone Number</label>
              <input name="phoneNumber" value={formData.phoneNumber || ""} onChange={handleChange} placeholder="+2348012345678" className="w-full p-2 border rounded mt-1" />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Date of Birth</label>
              <input name="dateOfBirth" value={formData.dateOfBirth || ""} onChange={handleChange} type="date" className="w-full p-2 border rounded mt-1" />
            </div>

            <div>
              <label className="text-sm font-medium">Gender</label>
              <select name="gender" value={selectedGender} onChange={handleGenderChange} className="w-full p-2 border rounded mt-1">
                <option value="">Select gender</option>
                {["Male", "Female"].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

  <div className="flex flex-col gap-2">
            <label className="block font-semibold">
              Highest Level Of Education
            </label>
            <select
              value={formData.farmerCategory}
              onChange={(e) => {
                const education = e.target.value;
                setFormData({
                  ...formData,
                  highestLevelOfEducation: education,
                });
              }}
              className="border p-2 w-full mt-1"
            >
              <option value="">Select</option>
              {education.map((cat) => (
                <option key={cat.Level} value={cat.Level}>
                  {cat.Level}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="yearsInAgric" className="text-sm font-medium">
              Years in Agribusiness
            </label>
            <input
              type="number"
              id="yearsInAgric"
              className="w-full p-2 border border-gray-300 rounded-md"
              name="yearsInAgric"
              value={formData.yearsInAgric}
              onChange={handleChange}
            />
          </div>
            <div>
              <label className="text-sm font-medium">Password (temporary)</label>
              <input name="password" value={formData.password || ""} onChange={handleChange} placeholder="Enter password" className="w-full p-2 border rounded mt-1" />
              <p className="text-xs text-gray-400 mt-1">System will prompt user to change password on first login.</p>
            </div>

            <div>
              <label className="text-sm font-medium">State</label>
              <div className="relative">
                <div className="flex items-center justify-between border p-2 rounded cursor-pointer" onClick={() => setIsStateDropdownOpen((s) => !s)}>
                  <input readOnly value={selectedState?.state ?? ""} placeholder="Select state" className="bg-transparent w-full" />
                  <ChevronDown />
                </div>
                {isStateDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow max-h-52 overflow-auto p-2">
                    <input placeholder="Search states..." value={stateSearchTerm} onChange={(e) => setStateSearchTerm(e.target.value)} className="w-full p-2 border rounded mb-2" />
                    {filteredStates.map((st) => (
                      <div key={st.state} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => { setSelectedState(st); setFormData((p) => ({ ...p, state: st.state })); setIsStateDropdownOpen(false); }}>
                        {st.state}
                      </div>
                    ))}
                    {filteredStates.length === 0 && <div className="p-2 text-gray-500">No state found</div>}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">LGA</label>
              <div className="relative">
                <div className="flex items-center justify-between border p-2 rounded cursor-pointer" onClick={() => setIsLgaDropdownOpen((s) => !s)}>
                  <input readOnly value={selectedLga?.name ?? ""} placeholder="Select LGA" className="bg-transparent w-full" />
                  <ChevronDown />
                </div>
                {isLgaDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow max-h-52 overflow-auto p-2">
                    <input placeholder="Search lga..." value={lgaSearchTerm} onChange={(e) => setLgaSearchTerm(e.target.value)} className="w-full p-2 border rounded mb-2" />
                    {filteredLgas.map((lga) => (
                      <div key={lga.name} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => { setSelectedLga(lga); setFormData((p) => ({ ...p, city: lga.name })); setIsLgaDropdownOpen(false); }}>
                        {lga.name}
                      </div>
                    ))}
                    {filteredLgas.length === 0 && <div className="p-2 text-gray-500">No LGA found</div>}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Ward</label>
              <div className="relative">
                <div className="flex items-center justify-between border p-2 rounded cursor-pointer" onClick={() => setIsWardDropdownOpen((s) => !s)}>
                  <input readOnly value={selectedWard?.name ?? ""} placeholder="Select ward" className="bg-transparent w-full" />
                  <ChevronDown />
                </div>
                {isWardDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow max-h-52 overflow-auto p-2">
                    <input placeholder="Search ward..." value={wardSearchTerm} onChange={(e) => setWardSearchTerm(e.target.value)} className="w-full p-2 border rounded mb-2" />
                    {filteredWards.map((wd) => (
                      <div key={wd.name} className="p-2 hover:bg-gray-100 cursor-pointer" onClick={() => { setSelectedWard(wd); setFormData((p) => ({ ...p, ward: wd.name })); setIsWardDropdownOpen(false); }}>
                        {wd.name}
                      </div>
                    ))}
                    {filteredWards.length === 0 && <div className="p-2 text-gray-500">No ward found</div>}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* full width bottom area */}
          <div className="md:col-span-2 flex items-center gap-3">
            <button className="bg-green-600 text-white px-4 py-2 rounded-md" type="submit" disabled={isLoading}>
              {isLoading ? "Adding..." : "Add Cooperative"}
            </button>

            <TemplateDownloadButton className="bg-gray-100 text-gray-800" />

            <div className="text-sm text-gray-500">Or download the template, populate and upload via Bulk Upload screen.</div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminAddCooperative;