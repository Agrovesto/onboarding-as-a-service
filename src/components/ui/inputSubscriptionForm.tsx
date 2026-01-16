import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { InputFinancingConfig, Scheme } from "@/services/admin/settings/types";
import moment from "moment";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";

interface SubscriptionModalProps {
  isSubscriptionFormOpen: boolean;
  onClose: () => void;
  businessCode: string;
  selectedFarmer?: { userId: string; name: string };
  schemes: Scheme[];
  configurations: InputFinancingConfig[];
  onSubmit: (payload: any) => Promise<void>;
  defaultSubscribedBy?: "agent" | "cooperative" | "farmer";
}

const InputSubscriptionForm: React.FC<SubscriptionModalProps> = ({
  isSubscriptionFormOpen,
  onClose,
  businessCode,
  selectedFarmer,
  schemes,
  configurations,
  onSubmit,
  defaultSubscribedBy = "farmer",
}) => {
  const [selectedSchemeId, setSelectedSchemeId] = useState<number | null>(null);
  const [calculatedEquity, setCalculatedEquity] = useState<number>(0);
  const [calculatedRepayment, setCalculatedRepayment] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  // new states for payment handling
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "manual" | "">("");
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentEvidence, setPaymentEvidence] = useState<File | null>(null);
  const [agreeToDebit, setAgreeToDebit] = useState(false); // ✅ NEW
 const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
console.log(isCheckingBalance)
  const selectedScheme = useMemo(
    () => schemes.find((s) => s.id === selectedSchemeId),
    [selectedSchemeId, schemes]
  );

  const selectedConfig = useMemo(() => {
    if (!selectedScheme) return null;
    return configurations.find(
      (c) => c.configurationCode === selectedScheme.configurationCode
    );
  }, [selectedScheme, configurations]);

  // calculate expected equity + repayment automatically
  useEffect(() => {
    if (!selectedScheme || !selectedConfig) return;

    const { subscriptionConfig, repaymentConfig } = selectedConfig;
    const total = selectedScheme.totalValue || 0;

    // --- Equity ---
    if (
      subscriptionConfig?.requiresEquity &&
      subscriptionConfig.isEquityInPercentage
    ) {
      setCalculatedEquity((subscriptionConfig.equityPercentage / 100) * total);
    } else if (
      subscriptionConfig?.isEquityStaticFee &&
      subscriptionConfig.equityStaticFee > 0
    ) {
      setCalculatedEquity(subscriptionConfig.equityStaticFee);
    } else {
      setCalculatedEquity(0);
    }

    // --- Repayment ---
    if (repaymentConfig?.isRepaymentInPercentage) {
      setCalculatedRepayment(
        (total * repaymentConfig.expectedRepaymentPercentage) / 100
      );
    } else if (repaymentConfig?.isRepaymentStaticFee) {
      setCalculatedRepayment(repaymentConfig.repaymentStaticFee);
    } else {
      setCalculatedRepayment(total);
    }
  }, [selectedConfig, selectedScheme]);

  // auto-check eligibility
  useEffect(() => {
    if (!selectedScheme || !selectedConfig) return;

    const { subscriptionConfig } = selectedConfig;
    let msg: string | null = null;
    let status: string = "";

    const now = moment();
    const open = moment(selectedScheme.subscriptionOpenDate);
    const close = moment(selectedScheme.subscriptionCloseDate);

    if (!selectedScheme.isActive) {
      msg = "❌ This scheme is inactive.";
    } else if (now.isBefore(open)) {
      msg = `⏳ Subscription not yet open. Opens on ${open.format("MMM D, YYYY")}`;
    } else if (now.isAfter(close)) {
      msg = `❌ Subscription closed on ${close.format("MMM D, YYYY")}`;
    } else if (
      defaultSubscribedBy === "farmer" &&
      !subscriptionConfig.allowFarmerSelfSubscription
    ) {
      msg = "⚠️ This configuration only allows cooperative subscriptions.";
    } else if (
      defaultSubscribedBy === "cooperative" &&
      !subscriptionConfig.allowCooperativeSubscription
    ) {
      msg = "⚠️ Cooperative subscriptions are not permitted for this scheme.";
    } else {
      status = "✅ Subscription is currently open!";
    }

    setErrorMessage(msg);
    setStatusMessage(status);
  }, [selectedConfig, selectedScheme, defaultSubscribedBy]);

 useEffect(() => {
    const fetchBalance = async () => {
      if (paymentMethod === "wallet" && selectedFarmer) {
        try {
          const params = {
            businessCode:businessCode,
            userId: selectedFarmer.userId
          };
          setIsCheckingBalance(true);
          var response =await settingsApis.getWalletBalance(params);
          setWalletBalance(response.data.balance);
        } catch (err) {
          console.error("Failed to fetch wallet balance:", err);
          setWalletBalance(null);
        } finally {
          setIsCheckingBalance(false);
        }
      }
    };
    fetchBalance();
  }, [paymentMethod, selectedFarmer]);

  const handleSubmit = async () => {
    if (!selectedFarmer || !selectedScheme || !selectedConfig) return;

    const requiresEquity = selectedConfig.subscriptionConfig.requiresEquity;

   if (requiresEquity && !paymentMethod) {
       toast.error("Please select how you want to handle equity payment.");
      return;
    }

    if (requiresEquity && paymentMethod === "wallet") {
      if (!agreeToDebit) {
        toast.error("You must agree to allow Agrovesto to debit your wallet.");
        return;
      }

      if (walletBalance !== null && walletBalance < calculatedEquity) {
         toast.error(
          `Insufficient wallet balance. You have ₦${walletBalance.toLocaleString()}, but ₦${calculatedEquity.toLocaleString()} is required. Please fund your wallet.`
        );
        return;
      }
    }

    setIsSubmitting(true);

    const payload: any = {
      farmerId: selectedFarmer.userId,
      schemeId: selectedScheme.id,
      configurationCode: selectedConfig.configurationCode,
      subscribedBy: defaultSubscribedBy,
      equityAmount: calculatedEquity,
      paymentMethod,
      agreeToDebit,
      subscriberUserId: selectedFarmer.userId,
      transactionReference: transactionReference || null,
    };

    if (paymentEvidence) {
      payload.paymentEvidence = paymentEvidence;
    }

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isSubscriptionFormOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
      <Card className="bg-white w-full max-w-lg rounded-2xl shadow-lg p-6">
        <CardContent>
          <h2 className="text-xl font-semibold mb-3 text-gray-800">
            Subscribe to Input Financing
          </h2>

          <p className="text-gray-600 mb-2">
            Farmer: <strong>{selectedFarmer?.name}</strong>
          </p>

          {/* Scheme selection */}
          <label className="block mb-3">
            <span className="text-sm font-medium">Select Scheme</span>
            <select
              className="w-full mt-1 border p-2 rounded-md"
              value={selectedSchemeId ?? ""}
              onChange={(e) => setSelectedSchemeId(Number(e.target.value))}
            >
              <option value="">-- Select a scheme --</option>
              {schemes
                ?.filter((s) => s.isActive)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.schemeName || s.description} — {s.commodity}
                  </option>
                ))}
            </select>
          </label>

          {/* Configuration Summary */}
          {selectedConfig && selectedScheme && (
            <div className="bg-gray-50 p-4 rounded-md mt-3 space-y-2 text-sm text-gray-700">
              <h3 className="text-sm font-semibold text-gray-800">
                Scheme Overview
              </h3>
              <p>
                <strong>Total Scheme Value:</strong> ₦
                {selectedScheme.totalValue.toLocaleString()}
              </p>
              <p>
                <strong>Subscription Window:</strong>{" "}
                {moment(selectedScheme.subscriptionOpenDate).format("MMM D")} -{" "}
                {moment(selectedScheme.subscriptionCloseDate).format("MMM D, YYYY")}
              </p>

              <h3 className="pt-2 font-semibold text-gray-800">
                Configuration Details
              </h3>
              <p>
                Equity Required:{" "}
                {selectedConfig.subscriptionConfig.requiresEquity ? "✅ Yes" : "❌ No"}
              </p>

              {selectedConfig.subscriptionConfig.requiresEquity && (
                <>
                  <p>
                    Type: {selectedConfig.subscriptionConfig.equityType} <br />
                    Calculated Equity: ₦{calculatedEquity.toLocaleString()} (
                    {selectedConfig.subscriptionConfig.isEquityInPercentage
                      ? `${selectedConfig.subscriptionConfig.equityPercentage}%`
                      : "Static Fee"}
                    )
                  </p>

                  {/* --- New Equity Payment Section --- */}
                  <div className="mt-3 border-t pt-3">
                    <h4 className="font-semibold mb-1">Equity Payment Method</h4>
                    <div className="space-y-2">
                      {/* Option 1: Wallet Debit */}
                      <label className="flex items-center space-x-2">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="wallet"
                          checked={paymentMethod === "wallet"}
                          onChange={() => {
                            setPaymentMethod("wallet");
                            setAgreeToDebit(false);
                          }}
                        />
                        <span>Debit my wallet automatically</span>
                      </label>

                      {/* Agree to debit wallet */}
                      {paymentMethod === "wallet" && (
                        <div className="ml-5 mt-1 space-y-1">
                          <p className="text-yellow-600 text-xs">
                            ⚠️ Ensure you have enough balance in your wallet.
                            Otherwise, please fund it before submitting.
                          </p>
                          <label className="flex items-center space-x-2 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              checked={agreeToDebit}
                              onChange={(e) => setAgreeToDebit(e.target.checked)}
                            />
                            <span>I agree to allow Agrovesto debit my wallet for this equity payment.</span>
                          </label>
                        </div>
                      )}

                      {/* Option 2: Manual Payment */}
                      <label className="flex items-center space-x-2 mt-2">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="manual"
                          checked={paymentMethod === "manual"}
                          onChange={() => {
                            setPaymentMethod("manual");
                            setAgreeToDebit(false);
                          }}
                        />
                        <span>I’ve already made payment (upload evidence)</span>
                      </label>

                      {paymentMethod === "manual" && (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            placeholder="Transaction Reference"
                            className="w-full border p-2 rounded-md"
                            value={transactionReference}
                            onChange={(e) => setTransactionReference(e.target.value)}
                          />
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) =>
                              setPaymentEvidence(e.target.files?.[0] || null)
                            }
                            className="w-full border p-2 rounded-md"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              <h3 className="pt-2 font-semibold text-gray-800">
                Repayment Details
              </h3>
              <p>
                Expected Repayment: ₦{calculatedRepayment.toLocaleString()} (
                {selectedConfig.repaymentConfig.expectedRepaymentPercentage}%)
              </p>
              <p>
                Duration: {selectedConfig.repaymentConfig.repaymentDurationInMonths} months
              </p>
              <p>
                Repayment Period:{" "}
                {moment(selectedScheme.repaymentStartDate).format("MMM D, YYYY")} →{" "}
                {moment(selectedScheme.repaymentEndDate).format("MMM D, YYYY")}
              </p>

              <h3 className="pt-2 font-semibold text-gray-800">Disbursement</h3>
              <p>
                Mode: {selectedConfig.disbursementConfig.disbursementMode} →{" "}
                {selectedConfig.disbursementConfig.disbursementTarget}
              </p>
            </div>
          )}

          {/* Status messages */}
          {statusMessage && (
            <div className="text-green-600 bg-green-50 border border-green-200 p-2 mt-3 rounded-md">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="text-red-500 bg-red-50 border border-red-200 p-2 mt-3 rounded-md">
              {errorMessage}
            </div>
          )}

          <div className="flex justify-end mt-5 space-x-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!!errorMessage || !selectedScheme || isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Subscription"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InputSubscriptionForm;
