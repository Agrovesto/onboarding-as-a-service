/* eslint-disable react/react-in-jsx-scope */

import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CreditScore = () => {
  const navigate = useNavigate();

  // Mock preview data (for "Coming Soon")
  const sampleData = [
    { name: "John Doe", nin: "12345678901", cooperative: "GreenFarm Coop", score: 750, risk: "Low" },
    { name: "Amina Yusuf", nin: "98765432109", cooperative: "Agro Women Coop", score: 620, risk: "Moderate" },
    { name: "Chinedu Obi", nin: "56789012345", cooperative: "Youth Farmers Assoc", score: 480, risk: "High" },
  ];

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      {/* Coming Soon Section */}
      <div className="mt-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800">Farmer Credit Scores</h1>
        <p className="mt-2 text-gray-600">
          This feature is <span className="font-semibold text-green-600">coming soon</span> 🚀.  
          You’ll be able to view, filter, and analyze farmers’ creditworthiness here.
        </p>
      </div>

      {/* Preview Table */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold mb-3 text-gray-700 text-center">
          Preview of Credit Scoring Table
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200 rounded-lg text-left">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="p-3 border-b">Farmer Name</th>
                <th className="p-3 border-b">NIN</th>
                <th className="p-3 border-b">Cooperative</th>
                <th className="p-3 border-b text-center">Score</th>
                <th className="p-3 border-b text-center">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {sampleData.map((farmer, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="p-3 border-b font-medium">{farmer.name}</td>
                  <td className="p-3 border-b">{farmer.nin}</td>
                  <td className="p-3 border-b">{farmer.cooperative}</td>
                  <td className="p-3 border-b text-center font-bold">{farmer.score}</td>
                  <td className="p-3 border-b text-center">
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${
                        farmer.risk === "Low"
                          ? "bg-green-100 text-green-700"
                          : farmer.risk === "Moderate"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {farmer.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-gray-500 mt-3 text-center">
          *This is just a sample preview. Actual credit scores will be calculated based on 
          farmers’ activity, repayment history, and other key indicators.
        </p>
      </div>
    </div>
  );
};

export default CreditScore;
