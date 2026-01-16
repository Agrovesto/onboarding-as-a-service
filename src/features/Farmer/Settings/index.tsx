import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { User, Tractor, Wallet, Lock, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { sharedApis } from "@/services/shared";
import { FarmerDetailDto } from "@/services/shared/type";

const FarmerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FarmerDetailDto | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await sharedApis.farmerDetail();

        setProfile(res.data);
        console.log("Farmer Profile:", profile);
      } catch (error) {
        toast.error("Unable to load farmer profile");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin w-6 h-6 text-green-600" />
        <span className="ml-2 text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ✅ Profile Section (conditionally rendered) */}
      {/* {profile ? (
        <div className="space-y-2">
          <p>Farmer Name: {profile?.farmer?.name || "N/A"}</p>
          <p>Cooperative: {profile?.cooperative?.name || "N/A"}</p>
          <p>
            NIN Verified:{" "}
            <span
              className={`font-semibold ${
                profile?.farmer?.isNinVerified
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {profile?.farmer?.isNinVerified ? "Verified" : "Not Verified"}
            </span>
          </p>

          {profile?.farmer?.valueChainItems &&
          profile.farmer.valueChainItems.length > 0 ? (
            <div>
              <p className="font-semibold mt-2">Value Chains:</p>
              <ul className="list-disc list-inside">
                {profile.farmer.valueChainItems.map(
                  (vc: any, index: number) => (
                    <li key={index}>
                      <span className="font-medium">
                        {vc.typeName || "N/A"}
                      </span>
                      {vc.items && vc.items.length > 0 && (
                        <ul className="list-circle list-inside ml-4">
                          {vc.items.map((item: any, idx: number) => (
                            <li key={idx}>{item.name || "N/A"}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                )}
              </ul>
            </div>
          ) : (
            <p>No Value Chains Assigned</p>
          )}
        </div>
      ) : (
        <div className="bg-red-50 p-4 rounded-xl text-red-700">
          Farmer profile unavailable.
        </div>
      )} */}

      {/* ✅ Settings Cards (always render) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        {/* Profile Update */}
        <Card
          onClick={() => navigate(`/farmer/profile`)}
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-blue-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <User className="w-10 h-10 text-blue-600" />
            </div>
            <CardTitle className="text-lg font-semibold">
              Update Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Edit your personal and contact details.
            </p>
          </CardContent>
        </Card>

        {/* Farm Management */}
        <Card
          onClick={() =>
            navigate(`/farmer/farm-visitation/capture-coordinates`)
          }
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-green-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Tractor className="w-10 h-10 text-green-600" />
            </div>
            <CardTitle className="text-lg font-semibold">My Farms</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              View and manage all farms registered under your account.
            </p>
          </CardContent>
        </Card>

        {/* Wallet */}
        <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-gradient-to-br from-yellow-600 to-green-700">
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Wallet className="w-10 h-10 text-yellow-600" />
            </div>
            <CardTitle className="text-lg font-semibold">
              <span className="font-semibold text-lg">Agrovesto Pay</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <h2 className="text-2xl font-bold tracking-widest">
              **** **** **** 1234
            </h2>
            <p className="text-sm text-gray-600">
              Fund your wallet and track your transactions.
            </p>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card
          onClick={() => navigate(`/farmer/settings/change-password`)}
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-red-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Lock className="w-10 h-10 text-red-600" />
            </div>
            <CardTitle className="text-lg font-semibold">
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Update your login credentials for better security.
            </p>
          </CardContent>
        </Card>

        {/* Farm Manager */}
        {/* <Card
          onClick={() => navigate(`/farmer/farm-manager/create`)}
          className="cursor-pointer hover:shadow-lg transition-all duration-300 rounded-2xl bg-purple-50"
        >
          <CardHeader className="flex flex-col items-start gap-3">
            <div className="p-3 rounded-full bg-white shadow-md">
              <Users className="w-10 h-10 text-purple-600" />
            </div>
            <CardTitle className="text-lg font-semibold">
              Farm Manager
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">
              Create a profile for your farm manager to oversee operations.
            </p>
          </CardContent>
        </Card> */}
      </div>
    </div>
  );
};

export default FarmerDashboard;
