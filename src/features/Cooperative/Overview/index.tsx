import { Check, X, User, Mail, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@headlessui/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSelector } from "react-redux";
import WithdrawModal from "@/components/ui/withdrawalModal";
import { useEffect, useState } from "react";
import {
  selectBusinessCode,
  selectBusinessName,
} from "@/states/slices/businessReducer";
import { sharedApis } from "@/services/shared";
import { operationApis } from "@/services/operation";
import { Farmers } from "@/services/admin/farmers/types";
import moment from "moment";
import { useNavigate } from "react-router-dom";
const CooperativeDashboard = () => {
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const businessName = useSelector(selectBusinessName);
  const [accountDetails, setAccountDetails] = useState<any>(null);
  const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [farmers, setFarmers] = useState<Farmers[]>([]);

  const getUserWallet = async () => {
    try {
      const params = {
        env: import.meta.env.VITE_ENV,
        userId: "",
        businessCode: businessCode,
      };
      const response = await sharedApis.getUserWallet(params);

      setAccountDetails(response.data.data);
    } catch (error) {
      console.error("Error fetching account details:", error);
    }
  };

  useEffect(() => {
    getUserWallet();
  }, []);

  const getFarmersByCooperative = async () => {
    const response = await operationApis.farmersByCooperative({
      pageSize,
      pageNumber,
      cooperativeId: 0,
    });
    setFarmers(response.data);
    setIsLoading(false);
  };

  useEffect(() => {
    getFarmersByCooperative();
  }, [pageSize, pageNumber]);

  const filteredFarmers = Array.isArray(farmers)
    ? farmers.filter((farmer) =>
        (farmer?.name || "").toLowerCase().includes(search.toLowerCase())
      )
    : [];

  const paginatedFarmers = filteredFarmers.slice(
    (pageNumber - 1) * pageSize,
    pageNumber * pageSize
  );

  const totalPages = Math.ceil(filteredFarmers.length / pageSize);
  // Derived metrics
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };
  const totalFarmers = filteredFarmers.length;

  const pendingVerifications = 0; //farmers.filter(farmer => farmer. === 'Unverified' || farmer.isVerified === false).length;

  const totalFarmSize = 0; //farmers.reduce((acc, farmer) => acc + (parseFloat(farmer.farmSize) || 0), 0);

  const pendingApprovals = 0; //farmers.filter(farmer => farmer.approvalStatus === 'Pending' || farmer.isApproved === false).length;

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Main Content */}
      <div className="flex-1 p-4 md:p-6 bg-gray-50">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h1 className="text-xl font-semibold">Cooperative Dashboard</h1>
          <Input
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search anything in ${businessName}`}
            className="w-full md:w-80"
          />
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent>
              <p className="text-sm text-gray-600">Total Farmers Onboarded</p>
              <p className="text-2xl font-bold">{totalFarmers}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <p className="text-sm text-gray-600">Pending Verifications</p>
              <p className="text-2xl font-bold">{pendingVerifications}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <p className="text-sm text-gray-600">Total Farm Size</p>
              <p className="text-2xl font-bold">
                {totalFarmSize.toLocaleString()} (Hectares)
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <p className="text-sm text-gray-600">Pending Approvals</p>
              <p className="text-2xl font-bold">{pendingApprovals}</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions and Recent Activities */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="space-y-4">
            <Card>
              <CardContent>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    navigate(`/cooperative/cooperative-management`)
                  }
                >
                  View farmer list
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    navigate(`/cooperative/cooperative-management/add-farmer`)
                  }
                >
                  Add new farmer
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Button variant="outline" className="w-full">
                  My Wallet
                </Button>
                <p className="text-xl font-semibold">
                  {(accountDetails?.availableBalance ?? 0).toLocaleString(
                    "en-NG",
                    {
                      style: "currency",
                      currency: "NGN",
                    }
                  )}
                </p>
                <WithdrawModal
                  availableBalance={accountDetails?.availableBalance ?? 0}
                />
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Farmers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  {isLoading ? (
                    <div className="text-center py-6">Loading farmers...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      {/* existing table here */}
                    </div>
                  )}

                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th className="p-2">Name</th>
                        <th className="p-2">Date Added</th>
                        <th className="p-2">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedFarmers.map((farmer: Farmers, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2 flex items-center gap-2">
                            <img
                              src={`https://i.pravatar.cc/30?img=${idx + 1}`}
                              alt="avatar"
                              className="rounded-full w-6 h-6"
                            />
                            {farmer?.name || "N/A"}
                          </td>
                          <td className="p-2">
                            {farmer?.onBoardedOn
                              ? moment(farmer.onBoardedOn).format(
                                  "DD/MM/YYYY | hh:mm A"
                                )
                              : "N/A"}
                          </td>
                          <td className="p-2 flex gap-2">
                            <Button
                              size="sm"
                              className="bg-green-500 text-white p-1"
                            >
                              <Check size={16} />
                            </Button>
                            <Button
                              size="sm"
                              className="bg-red-500 text-white p-1"
                            >
                              <X size={16} />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex justify-end mt-4 gap-2">
                    {totalPages > 1 && (
                      <div className="flex justify-end mt-4 gap-2">
                        {Array.from({ length: totalPages }, (_, i) => (
                          <Button
                            key={i}
                            variant={
                              pageNumber === i + 1 ? "default" : "outline"
                            }
                            onClick={() => handlePageChange(i + 1)}
                          >
                            {i + 1}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Pending Approvals and Notifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                {
                  icon: <User size={16} />,
                  text: "You added Umar Hamad",
                  time: "2 hours ago",
                },
                {
                  icon: <Mail size={16} />,
                  text: "You verified Aliu Fawas",
                  time: "4 hours ago",
                },
                {
                  icon: <LogIn size={16} />,
                  text: "You login through another device",
                  time: "Yesterday",
                },
                {
                  icon: <LogIn size={16} />,
                  text: "You login through another device",
                  time: "Yesterday",
                },
                {
                  icon: <Mail size={16} />,
                  text: "You verified Aliu Fawas",
                  time: "4 hours ago",
                },
              ].map((activity, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-green-600">{activity.icon}</span>
                  <div>
                    <p className="text-sm">{activity.text}</p>
                    <p className="text-xs text-gray-400">{activity.time}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold">Cooperative meeting</h4>
                <p className="text-green-600 text-sm">● Feb 22nd, 2025</p>
                <p className="text-sm">
                  You have been invited to the cooperative meeting hold on in
                  Kano state
                </p>
              </div>
              <div>
                <h4 className="font-semibold">Agrovesto Agent Visitation</h4>
                <p className="text-green-600 text-sm">● Mar 10th, 2025</p>
                <p className="text-sm">
                  Agrovesto agent is coming to take some geographic readings of
                  our members in Utako
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CooperativeDashboard;
