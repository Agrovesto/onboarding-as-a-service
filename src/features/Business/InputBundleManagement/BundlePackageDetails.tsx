/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/react-in-jsx-scope */
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const BundlePackageDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { bundlePackage, bundleName } = location.state || {
    bundlePackage: [],
    bundleName: "Unknown Bundle",
  };
  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Package Details for {bundleName}</h2>

      </div>

      {bundlePackage.length > 0 ? (
        <table className="min-w-full bg-white border border-gray-200">
          <thead>
            <tr className="bg-green-50">
              <th className="px-4 py-2 border">ID</th>
              <th className="px-4 py-2 border">Name</th>
              <th className="px-4 py-2 border">Unit</th>
              {/* <th className="px-4 py-2 border">Warehouse Inventory ID</th> */}
            </tr>
          </thead>
          <tbody>
            {bundlePackage.map((pkg: any) => (
              <tr key={pkg.id} className="border-b">
                <td className="px-4 py-2 border">{pkg.id}</td>
                <td className="px-4 py-2 border">{pkg.name}</td>
                <td className="px-4 py-2 border">{pkg.unit}</td>
                {/* <td className="px-4 py-2 border">{pkg.warehouseInputInventoryId}</td> */}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-gray-500">No package details available.</p>
      )}
    </div>
  );
};

export default BundlePackageDetails;
