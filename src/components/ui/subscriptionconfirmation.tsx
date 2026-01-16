import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import axios from "axios";

interface SubscriptionDetails {
  id: string;
  farmerName: string;
  schemeName: string;
  warehouseName: string;
  totalValue: number;
  paymentProofUrl?: string;
  paymentStatus: "Pending" | "Awaiting Confirmation" | "Completed";
}

interface Props {
  role: "Farmer" | "Agent" | "Cooperative" | "Admin";
}

const SubscriptionConfirmationPage: React.FC<Props> = ({ role }) => {
  const { id } = useParams();
  const [subscription, setSubscription] = useState<SubscriptionDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchSubscription();
  }, [id]);

  const fetchSubscription = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get(`/api/subscription/${id}`);
      setSubscription(res.data);
    } catch (err) {
      toast.error("Failed to fetch subscription details");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!subscription) return;
    try {
      setIsLoading(true);
      await axios.post(`/api/subscription/${subscription.id}/approve`);
      toast.success("Payment approved successfully!");
      fetchSubscription();
    } catch {
      toast.error("Failed to approve payment");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadProof = () => {
    // Navigate or open modal to upload page
    window.location.href = `/subscription/${subscription?.id}/upload-proof`;
  };

  if (isLoading) return <p className="text-center mt-10">Loading...</p>;
  if (!subscription) return <p className="text-center mt-10">Subscription not found</p>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Subscription Confirmation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-b pb-3">
            <p className="font-semibold text-gray-700">{subscription.farmerName}</p>
            <p className="text-sm text-gray-500">Farmer</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600">Scheme:</p>
              <p className="font-medium">{subscription.schemeName}</p>
            </div>
            <div>
              <p className="text-gray-600">Warehouse:</p>
              <p className="font-medium">{subscription.warehouseName}</p>
            </div>
            <div>
              <p className="text-gray-600">Total Value:</p>
              <p className="font-medium">₦{subscription.totalValue.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-600">Payment Status:</p>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  subscription.paymentStatus === "Completed"
                    ? "bg-green-100 text-green-800"
                    : subscription.paymentStatus === "Awaiting Confirmation"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {subscription.paymentStatus}
              </span>
            </div>
          </div>

          {subscription.paymentProofUrl && (
            <div>
              <p className="text-gray-600 mb-1">Payment Proof:</p>
              <a
                href={subscription.paymentProofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                View Proof
              </a>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4 border-t mt-4">
            {role === "Farmer" && subscription.paymentStatus === "Pending" && (
              <Button onClick={handleUploadProof} variant="outline">
                <Upload className="mr-2 h-4 w-4" /> Upload Payment Proof
              </Button>
            )}

            {["Admin", "Agent", "Cooperative"].includes(role) &&
              subscription.paymentStatus === "Awaiting Confirmation" && (
                <Button onClick={handleApprove} disabled={isLoading}>
                  {isLoading ? "Approving..." : "Approve Payment"}
                </Button>
              )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionConfirmationPage;
