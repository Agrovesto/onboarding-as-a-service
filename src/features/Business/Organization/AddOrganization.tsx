
import React, {  useState } from "react";
import { useNavigate } from "react-router-dom";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";
const AddOrganization = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    organizationName: "",
    contact: "",
    organizationEmail: "",
    contactPerson: "",
    contactEmail: "",
    password: "",
    location: "",
    userType: "Organization",
    
  });





  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      businessCode: businessCode,
      env: import.meta.env.VITE_ENV,
    };

    e.preventDefault();
    setIsLoading(true);
    console.log('organization', params);
    console.log('data', formData);
    try {
      const response = await settingsApis.onboardOrganization(params, formData);

      toast.success(response?.message);
      navigate("/business/org");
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


  return (
    <div className="flex flex-col gap-4 p-6">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <h1 className="text-2xl font-bold">Onboard Organization</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="organizationName" className="text-sm font-medium">
            Organization Name
          </label>
          <input
            type="text"
            id="organizationName"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Organization name"
            name="organizationName"
            value={formData.organizationName}
            onChange={handleChange}
          />
        </div>
<div className="flex flex-col gap-2">
          <label htmlFor="organizationEmail" className="text-sm font-medium">
            Organization Email
          </label>
          <input
            type="email"
            id="organizationEmail"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Organization email"
            name="organizationEmail"
            value={formData.organizationEmail}
            onChange={handleChange}
          />
        </div>


        <div className="flex flex-col gap-2">
          <label htmlFor="contactPerson" className="text-sm font-medium">
            Contact Person
          </label>
          <input
            type="text"
            id="contactPerson"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter contact person"
            name="contactPerson"
            value={formData.contactPerson}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact" className="text-sm font-medium">
            Phone Number
          </label>
          <input
            type="text"
            id="contact"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter phone number"
            name="contact"
            value={formData.contact}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="organizationEmail" className="text-sm font-medium">
            Contact Person Email
          </label>
          <input
            type="email"
            id="contactEmail"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Contact person email"
            name="contactEmail"
            value={formData.contactEmail}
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
          {isLoading ? "Please wait..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default AddOrganization;
