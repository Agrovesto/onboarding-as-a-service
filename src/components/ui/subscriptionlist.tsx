import React, { useEffect, useState } from "react";
import axios from "axios";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { Eye, Upload, CheckCircle, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import settingsApis from "@/services/admin/settings/settingsApi";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { selectUser } from "@/states/slices/authReducer"; // ensure you have user data in redux
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import moment from "moment";
import { useAppSelector } from "@/hooks";
import { selectRoles } from "@/states/slices/authReducer";
const SubscriptionListPage: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const user = useSelector(selectUser); // { role, id, agentId, cooperativeId, farmerId, etc. }

  const role = useAppSelector(selectRoles); // e.g. "Farmer" | "Agent" | "Cooperative" | "Admin"
console.log('role', role[0])
  useEffect(() => {
    if (businessCode && role) {
      fetchSubscriptions();
    }
  }, [filterStatus, role, businessCode]);

  const fetchSubscriptions = async () => {
    try {
      setIsLoading(true);

      // Build query parameters dynamically based on role
      const params: any = {
        businessCode,
      };

      if (filterStatus !== "All") params.status = filterStatus;

      if (role === "Farmer") {
        params.subscriberId = user?.id;
        params.subscriberType = "Farmer";
      } else if (role === "Agent") {
        params.agentId = user?.agentId;
      } else if (role === "Cooperative") {
        params.cooperativeId = user?.cooperativeId;
      } else if (role === "Organization") {
        params.isAdmin = true;
      }

      const res = await settingsApis.getSubscriptions(params);
      setSubscriptions(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load subscriptions");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      setIsLoading(true);
      await axios.post(`/api/subscription/${id}/approve`);
      toast.success("Subscription approved!");
      fetchSubscriptions();
    } catch {
      toast.error("Approval failed");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredData =
    filterStatus === "All"
      ? subscriptions
      : subscriptions.filter((s) => s.status === filterStatus);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex gap-3 items-center">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger onClick={() => setIsOpen(!isOpen)}>
              <SelectValue placeholder={filterStatus} />
            </SelectTrigger>

            {isOpen && (
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Awaiting Confirmation">
                  Awaiting Confirmation
                </SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            )}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <p className="text-center text-gray-500 mt-6">
          Loading subscriptions...
        </p>
      ) : filteredData.length === 0 ? (
        <p className="text-center text-gray-500 mt-6">
          No subscriptions found.
        </p>
      ) : (
        <div className="grid gap-4">
          {filteredData.map((sub) => (
            <Card key={sub.id} className="hover:shadow-md transition-all">
              <CardHeader className="flex justify-between items-center">
                <CardTitle className="text-lg font-medium">
                  Subscription Code: {sub.configurationCode}
                </CardTitle>
                <span
                  className={`px-3 py-1 rounded-full text-sm ${
                    sub.status === "Completed"
                      ? "bg-green-100 text-green-800"
                      : sub.status === "Awaiting Confirmation"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {sub.status}
                </span>
              </CardHeader>

              <CardContent className="space-y-2">
                <p>
                  <span className="font-medium text-gray-700">
                    Subscriber:
                  </span>{" "}
                  {sub.subscriberType}
                </p>
                <p>
                  <span className="font-medium text-gray-700">
                    Equity Amount:
                  </span>{" "}
                  ₦
                  {sub.equityAmount.toLocaleString("en-NG")}
                </p>
                <p>
                  <span className="font-medium text-gray-700">
                    Repayment Amount:
                  </span>{" "}
                  ₦
                  {sub.repaymentAmount.toLocaleString("en-NG")}
                </p>
                <p className="text-sm text-gray-500">
                  Subscribed On:{" "}
                  {moment(sub.createdOn).format("DD/MM/YYYY | hh:mm A")}
                </p>
                <p className="text-sm text-gray-500">
                  Repayment Start:{" "}
                  {moment(sub.repaymentStartDate).format("DD/MM/YYYY")}
                </p>

                {sub.paymentProofUrl && (
                  <a
                    href={sub.paymentProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 text-sm underline"
                  >
                    View Payment Proof
                  </a>
                )}

                <div className="flex gap-3 pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/subscription/${sub.id}/details`)}
                  >
                    <Eye className="mr-2 h-4 w-4" /> View
                  </Button>

                  {role === "Farmer" && sub.status === "Pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(`/subscription/${sub.id}/upload-proof`)
                      }
                    >
                      <Upload className="mr-2 h-4 w-4" /> Upload Proof
                    </Button>
                  )}

                  {["Admin", "Agent", "Cooperative"].includes(role) &&
                    sub.status === "Awaiting Confirmation" && (
                      <Button
                        size="sm"
                        onClick={() => handleApprove(sub.id)}
                        disabled={isLoading}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        {isLoading ? "Approving..." : "Approve"}
                      </Button>
                    )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SubscriptionListPage;
