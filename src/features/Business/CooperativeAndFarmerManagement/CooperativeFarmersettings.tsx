import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Users, Map, Package, Wallet, ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import cooperativeApis from "@/services/admin/cooperatives/cooperativeApis";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { Loader2 } from "lucide-react";
import moment from "moment";

const CooperativeFarmersSetting: React.FC = () => {
  const navigate = useNavigate();
  const { cooperativeId } = useParams();
  const businessCode = useSelector(selectBusinessCode);

  const [cooperative, setCooperative] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cooperativeDetails();
  }, []);

  const cooperativeDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        businessCode,
        id: Number(cooperativeId),
      };

      const response = await cooperativeApis.getCooperative(params);
      setCooperative(response?.data || {});
    } catch (err: any) {
      console.error(err);
      setError("Failed to load cooperative details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-gray-600">
        <Loader2 className="w-10 h-10 animate-spin mb-2 text-green-600" />
        <p>Loading cooperative details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-500">
        <p>{error}</p>
        <button
          onClick={cooperativeDetails}
          className="mt-4 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!cooperative) {
    return (
      <div className="p-6 text-center text-gray-500">
        Cooperative not found or no data available.
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-semibold">Cooperative Management</h2>
<button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      {/* Wallet Overview */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 text-white rounded-2xl p-6 shadow-lg flex justify-between items-center">
        <div>
          <p className="text-sm opacity-80">Cooperative Wallet Balance</p>
          <h1 className="text-3xl font-bold mt-1">
            ₦{cooperative?.wallet?.walletBalance?.toLocaleString() || "0.00"}
          </h1>
          <p className="text-sm mt-2 opacity-80">
            Last updated: {cooperative?.wallet?.lastUpdated || "N/A"}
          </p>
        </div>
        <div className="flex items-center justify-center bg-white/10 p-4 rounded-full">
          <Wallet className="w-10 h-10 text-white" />
        </div>
      </div>

      {/* Cooperative Profile */}
      <Card
        onClick={() => navigate(`/cooperative/profile/${cooperativeId}`)}
        className="cursor-pointer hover:shadow-xl transition-all duration-300 rounded-2xl"
      >
        <CardHeader className="flex items-center gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-full bg-gray-100 overflow-hidden">
            <img
              src={cooperative?.profileImage || "https://via.placeholder.com/80"}
              alt="Cooperative Logo"
              className="object-cover w-full h-full"
            />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold">
              {cooperative?.name || "Unnamed Cooperative"}
            </CardTitle>
            <p className="text-sm text-gray-500">
              OnBoarded On:  {moment(cooperative.onBoardedOn).format(
                                      "DD/MM/YYYY | hh:mm A"
                                    )}
            </p>
                       <p className="text-sm text-gray-500">
             Location:  {cooperative?.location} - {cooperative?.lga} - {cooperative?.state} 
            </p>
                        <p className="text-sm text-gray-500">
             Contact:  {cooperative?.phoneNumber || "N/A"}
            </p>
            <p className="text-sm text-gray-500">
              Members: {cooperative?.farmers.length || 0}
            </p>
          </div>
        </CardHeader>
      </Card>

      {/* Management Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        {/* Cooperative Inputs */}
        <Card
          onClick={() => navigate(`/cooperative/inputs/${cooperativeId}`)}
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-yellow-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Package className="w-10 h-10 text-yellow-600" />
            </div>
            <CardTitle className="text-lg font-semibold">Cooperative Inputs</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Manage agricultural inputs distributed to cooperative and members.
            </p>
          </CardContent>
        </Card>

        {/* Farm Mapping */}
        <Card
          onClick={() => navigate(`/business/cooperative-and-farmer-management/farm-plots/${cooperativeId}`)}
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-purple-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Map className="w-10 h-10 text-purple-600" />
            </div>
            <CardTitle className="text-lg font-semibold">Cooperative Farm Mapping</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Track and view mapped farms under this cooperative.
            </p>
          </CardContent>
        </Card>

        {/* Farmers */}
        <Card
          onClick={() =>
            navigate(`/business/cooperative-and-farmer-management/farmers/${cooperativeId}`)
          }
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-teal-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Users className="w-10 h-10 text-teal-600" />
            </div>
            <CardTitle className="text-lg font-semibold">Farmers</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Manage farmers under this cooperative and monitor their performance.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CooperativeFarmersSetting;
