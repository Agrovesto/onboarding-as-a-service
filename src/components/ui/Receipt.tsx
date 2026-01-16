import { BundlePackage } from "@/services/admin/bundlemgt/types";
import { User } from "lucide-react";
import moment from "moment";
import { forwardRef } from "react";

type ReceiptProps = {
  company: any;
  bundle: any;
  cooperative: any;
  farmer: any;
  inputs: BundlePackage[];
  others: any[];
  subscription: any;
  showOtherCosts: boolean;
};

const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  ({ company, bundle, cooperative, farmer, inputs, others, subscription, showOtherCosts }, ref) => {
    return (
      <div
        ref={ref}
        className="bg-white border rounded p-4 sm:p-6 shadow text-sm w-full max-w-[900px] mx-auto"
      >
        {/* Company Info */}
        <div className="space-y-2 mb-6 text-center">
          {company.logo ? (
            <img
              src={company.logo}
              alt={company.name}
              className="h-16 w-16 mx-auto rounded-full object-cover"
            />
          ) : (
            <User size={30} className="mx-auto text-green-700 bg-green-100 rounded-full p-2" />
          )}
          <h1 className="text-xl sm:text-2xl font-bold">{company.name}</h1>
        </div>

        {/* Info Segments */}
        <div className="space-y-6 mb-8 w-full">
          {[
            {
              titleRow: ["Farmer ID", "Farmer Name", "Payment Date", "Warehouse"],
              valueRow: [
                bundle?.farmerIdentifier,
                farmer.name,
                moment(subscription.paymentDate).format("DD/MM/YYYY | hh:mm A"),
                bundle.warehouseName,
              ],
            },
            {
              titleRow: ["Loan ID", "Maturity Date", "Bundle Type", "Cooperative Name"],
              valueRow: [
                subscription?.reference,
                moment(subscription.maturityDate).format("DD/MM/YYYY | hh:mm A"),
                subscription.interestedBundleName,
                cooperative.name,
              ],
            },
            {
              titleRow: ["Cash Contribution", "Repayment Value", "Bundle Number (hectare)", "Repayment Deadline"],
              valueRow: [
                bundle.expectedEquity.toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                }),
                (Number(bundle.bundlePrice) - Number(bundle.expectedEquity)).toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                }),
                subscription.quantityOfInterest,
                moment(subscription.maturityDate).format("DD/MM/YYYY | hh:mm A"),
              ],
            },
            {
              titleRow: ["Total Bundle Amount"],
              valueRow: [
                bundle.bundlePrice.toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                }),
              ],
            },
          ].map((section, idx) => (
            <div key={idx}>
              <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-[13px] font-semibold text-[#222]`}>
                {section.titleRow.map((title, i) => (
                  <p key={i} className="break-words whitespace-normal">{title}</p>
                ))}
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-[13px] text-[#222] mt-1`}>
                {section.valueRow.map((val, i) => (
                  <p key={i} className="break-words whitespace-normal">{val}</p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Inputs Taken Table */}
        <div className="space-y-2">
          <h2 className="text-base sm:text-lg font-semibold">Inputs Taken</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white border border-gray-200 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-2 border text-left">S/N</th>
                  <th className="p-2 border text-left">Items</th>
                  <th className="p-2 border text-left">Units</th>
                  <th className="p-2 border text-left">Unit Price</th>
                  <th className="p-2 border text-left">Total</th>
                </tr>
              </thead>
              <tbody>
                {inputs.map((item: BundlePackage, index) => (
                  <tr key={index} className="border-b">
                    <td className="px-4 py-2 border">{index + 1}</td>
                    <td className="px-4 py-2 border break-words whitespace-normal">{item.name}</td>
                    <td className="px-4 py-2 border">
                      {(Number(item.unit) * Number(bundle.quantityOfInterest)).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 border">
                      {item.price.toLocaleString("en-NG", {
                        style: "currency",
                        currency: "NGN",
                      })}
                    </td>
                    <td className="px-4 py-2 border">
                      {(Number(item.unit) * item.price * bundle.quantityOfInterest).toLocaleString("en-NG", {
                        style: "currency",
                        currency: "NGN",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
 {/* Other cost */}
    {showOtherCosts && others.length > 0 && (
  <div className="space-y-2 mt-6">
    <h2 className="text-base sm:text-lg font-semibold">Other Cost</h2>
    <div className="overflow-x-auto">
      <table className="min-w-full bg-white border border-gray-200 text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border text-left">S/N</th>
            <th className="p-2 border text-left">Name</th>
            <th className="p-2 border text-left">Amount</th>
          </tr>
        </thead>
        <tbody>
          {others.map((item: any, index) => (
            <tr key={index} className="border-b">
              <td className="px-4 py-2 border">{index + 1}</td>
              <td className="px-4 py-2 border break-words whitespace-normal">{item.name}</td>
              <td className="px-4 py-2 border">
                {item.amount.toLocaleString("en-NG", {
                  style: "currency",
                  currency: "NGN",
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)}

        {/* Declaration & Signatures */}
        <div className="mt-12 space-y-6">
          <p className="font-semibold text-sm leading-relaxed break-words">
            I, {farmer.name} of {cooperative.name} cooperative agree that I will use the inputs on my farmland and not sell, repay back in grains at the maturity date and pay interest of 25% if I exceed the due date.
          </p>

          <div className="flex flex-col md:flex-row justify-between gap-6 text-center text-sm mt-8">
            {["Warehouse Manager's Sign", "Cooperative Head's Sign", "Farmer's Sign"].map((label, i) => (
              <div key={i} className="w-full md:w-1/3">
                <p className="font-semibold">{label}</p>
                <div className="border-t border-gray-400 mt-6 mx-auto w-4/5 h-0" />
              </div>
            ))}
          </div>

          <p className="font-semibold text-sm mt-6 break-words">
            For more enquiries, please call {company.name} on {company.phone}.
          </p>
        </div>
      </div>
    );
  }
);

export default Receipt;
