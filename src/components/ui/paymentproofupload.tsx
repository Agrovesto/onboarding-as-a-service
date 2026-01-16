import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import toast from "react-hot-toast";
import { Checkbox } from "@headlessui/react";

interface SubscriptionDetail {
  id: string;
  schemeName: string;
  amount: number;
  requiresEquity: boolean;
  status: string;
}

export default function UploadProof() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [subscription, setSubscription] = useState<SubscriptionDetail | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [allowDebit, setAllowDebit] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fetch subscription details
  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const res = await fetch(`/api/subscriptions/${id}`);
        const data = await res.json();
        setSubscription(data);
      } catch (err) {
        console.error("Error fetching subscription details:", err);
      }
    };
    fetchSubscription();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowDebit) {
      toast.error("Please allow Agrovesto to debit your wallet before proceeding.");
      return;
    }

    if (!file && !transactionRef) {
      toast.error("Please upload a payment proof or enter a transaction reference.");
      return;
    }

    const formData = new FormData();
    if (file) formData.append("PaymentProof", file);
    formData.append("TransactionRef", transactionRef);
    formData.append("SubscriptionId", id!);
    formData.append("AllowDebit", allowDebit.toString());

    setLoading(true);
    try {
      const res = await fetch("/api/subscriptions/upload-proof", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      toast.success("Payment evidence uploaded successfully!");
      navigate("/subscriptions");
    } catch (err) {
      console.error("Upload failed:", err);
      toast.error("Something went wrong, please try again.");
    } finally {
      setLoading(false);
    }
  };
const handleCheckedChange = (value: boolean | "indeterminate") => {
  setAllowDebit(value === true);
};

  if (!subscription)
    return <p className="text-center text-gray-500 mt-10">Loading subscription...</p>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-xl font-semibold">Upload Payment Proof</h2>

          <div className="space-y-1">
            <p className="font-medium">{subscription.schemeName}</p>
            <p className="text-sm text-gray-600">
              Amount: ₦{subscription.amount.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">
              Status: <span className="font-semibold">{subscription.status}</span>
            </p>
          </div>

          {subscription.requiresEquity && (
            <div className="space-y-4 mt-6">
              <div>
                <label>Upload Payment Proof (optional)</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div>
                <label>Transaction Reference (optional)</label>
                <input
                  type="text"
                  placeholder="Enter transaction reference"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                />
              </div>

              <div className="flex items-start gap-2 mt-4">

<Checkbox
  id="allowDebit"
  checked={allowDebit}
  onChange={handleCheckedChange}
/>



                <label htmlFor="allowDebit" className="text-sm leading-tight">
                  I authorize Agrovesto to debit my wallet for this subscription.
                  <span className="block text-xs text-gray-500">
                    Ensure your wallet has enough funds or top up before continuing.
                  </span>
                </label>
              </div>

              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full mt-6"
              >
                {loading ? "Submitting..." : "Submit Payment Proof"}
              </Button>
            </div>
          )}

          {!subscription.requiresEquity && (
            <p className="text-sm text-green-600 mt-4">
              This scheme doesn’t require equity payment. You’re already enrolled!
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
