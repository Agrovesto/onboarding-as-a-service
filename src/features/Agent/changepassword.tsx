/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/react-in-jsx-scope */

import { operationApis } from "@/services/operation";

import { logout } from "@/states/slices/authReducer";
import { ArrowLeft } from "lucide-react";
import {  useState } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

const changepassword = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmNewPassword: ""
  });

 

  

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
   

    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await operationApis.changePassword(formData);

      toast.success(response?.message);
     dispatch(logout());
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
    <div className="flex flex-col gap-4 p-6 lg:p-0 pt-2 lg:pt-0">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <h1 className="lg:text-2xl font-semibold text-[24px]">Change Password</h1>
      <form
        className="flex flex-col gap-4 p-6 bg-white"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="oldPassword" className="text-sm font-medium">
            Old Password
          </label>
          <input
            type="password"
            id="oldPassword"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Old Password"
            name="oldPassword"
            value={formData.oldPassword}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="newPassword" className="text-sm font-medium">
            New Password
          </label>
          <input
            type="password"
            id="newPassword"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Enter Password"
            name="newPassword"
            value={formData.newPassword}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="confirmNewPassword" className="text-sm font-medium">
            Confirm Password
          </label>
          <input
            type="password"
            id="confirmNewPassword"
            className="w-full p-2 border border-gray-300 rounded-md"
            placeholder="Confirm Password"
            name="confirmNewPassword"
            value={formData.confirmNewPassword}
            onChange={handleChange}
          />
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

export default changepassword;


