
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";
const AddUser = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");

  const [formData, setFormData] = useState({
    fullName: "",
    phoneNumber: "",
    email: ""

  });

  const getRoles = async () => {
    try {
      const response = await settingsApis.getBusinessRoles();
      setRoles(response.data);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getRoles();
  }, []);
  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedRole(e.target.value);
  };




  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    const params = {
      defaultPassword: 'P@55w0rd*',
      roleName: selectedRole,
    };

    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await settingsApis.createBusinessWorker(params, formData);

      toast.success(response?.message);
      navigate("/business/user-management");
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

  // const formatInputDate = (date: string) => {
  //   if (!date) return "";
  //   const dateObj = new Date(date);
  //   return dateObj.toISOString().split("T")[0];
  // };

  return (
    <div className="flex flex-col gap-4 p-6 lg:p-0 pt-2 lg:pt-0">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <h1 className="lg:text-2xl font-semibold text-[24px]">Add Agent</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white lg:w-1/2 w-full"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="fullName" className="text-sm font-medium">
            Staff Name
          </label>
          <input
            type="text"
            id="fullName"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter name"
            name="fullName"
            value={formData.fullName}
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
        <div className="flex flex-col gap-2 ">
          <label htmlFor="roleName">Assig Role</label>
          <select
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
            name="roleName"
            id="roleName"
            value={selectedRole}
            onChange={handleRoleChange}
          >
            <option value="">Select Role</option>
            {roles

              .map((role) => (
                <option key={role.roleName} value={role.roleName}>
                  {role.roleDescription}
                </option>
              ))}
          </select>
        </div>


        <button
          type="submit"
          className="bg-green-500 text-white p-2 rounded-md"
          disabled={isLoading}
        >
          {isLoading ? "Adding..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default AddUser;
