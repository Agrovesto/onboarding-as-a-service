import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

type FarmerCreditHistory = {
  creditScore: number;
  riskLevel: "Low" | "Moderate" | "High";
  date: string;
};

const CreditHistory = () => {
  const [history, setHistory] = useState<FarmerCreditHistory[] | null>(null);

  const navigate = useNavigate();
  useEffect(() => {
    // Replace this with actual API call for the logged-in farmer's credit history
    const dummyHistory: FarmerCreditHistory[] = [
      {
        creditScore: 67,
        riskLevel: "Moderate",
        date: "2025-06-28T10:00:00Z",
      },
      {
        creditScore: 72,
        riskLevel: "Low",
        date: "2025-04-12T09:00:00Z",
      },
      {
        creditScore: 55,
        riskLevel: "High",
        date: "2025-02-15T11:30:00Z",
      },
    ];

    setTimeout(() => {
      setHistory(dummyHistory);
    }, 1000); // Simulate API delay
  }, []);

  if (!history) {
    return (
      <Card>
        <div className="h-5 bg-gray-300 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          <div className="h-4 bg-gray-200 rounded w-full" />
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
        </div>
      </Card>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <Card>
        <h2 className="text-lg font-semibold mb-3">Your Credit History</h2>
        {/* Coming Soon Section */}
        <div className="mt-6 text-center">
          <h1 className="text-2xl font-bold text-gray-800">
            Farmer Credit Scores
          </h1>
          <p className="mt-2 text-gray-600">
            This feature is{" "}
            <span className="font-semibold text-green-600">coming soon</span>{" "}
            🚀. You’ll be able to view, filter, and analyze farmers’
            creditworthiness here.
          </p>
        </div>

        <ul className="space-y-3">
          {history.map((entry, idx) => (
            <li
              key={idx}
              className="flex justify-between items-center border-b pb-2 last:border-0"
            >
              <div>
                <p className="font-bold">{entry.creditScore}</p>
                <p className="text-xs text-gray-500">
                  {new Date(entry.date).toLocaleDateString()}
                </p>
              </div>
              <span
                className={`text-xs px-3 py-1 rounded-full ${
                  entry.riskLevel === "Low"
                    ? "bg-green-200 text-green-900"
                    : entry.riskLevel === "Moderate"
                    ? "bg-yellow-200 text-yellow-900"
                    : "bg-red-200 text-red-900"
                }`}
              >
                {entry.riskLevel} Risk
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-gray-500 mt-3 text-center">
          *This is just a sample preview. Actual credit scores will be
          calculated based on farmers’ activity, repayment history, and other
          key indicators.
        </p>
      </Card>
    </div>
  );
};

export default CreditHistory;
