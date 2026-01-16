import { Input } from "@headlessui/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { selectBusinessName } from "@/states/slices/businessReducer";
import { useSelector } from "react-redux";

const topSelling = [
  {
    product: "Soybeans",
    price: 615971,
    quantity: 515,
    sales: 8901,
    views: 78901,
  },
  { product: "Maize", price: 890567, quantity: 768, sales: 7861, views: 45670 },
  { product: "Beans", price: 345890, quantity: 114, sales: 456, views: 890 },
];

const ProduceList = () => {
  const businessName = useSelector(selectBusinessName);
  const navigate = useNavigate();
  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="flex flex-col md:flex-row min-h-screen">
        {/* Main Content */}
        <div className="flex-1 p-4 md:p-6 bg-gray-50">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex gap-2">
              <Input
                placeholder={`Search anything in ${businessName}`}
                className="w-80"
              />
              <button
                className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
                onClick={() => navigate("/farmer/add-produce")}
              >
                {" "}
                <PlusCircle size={16} /> Add Produce
              </button>
            </div>
          </div>
          <p className="mt-2 text-gray-600">
            This feature is{" "}
            <span className="font-semibold text-green-600">coming soon</span>{" "}
            🚀. You’ll be able to view, filter, and analyze your Crops
            performance here.
          </p>
          {/* Top Selling Produce */}
          <Card>
            <CardHeader>
              <CardTitle>
                Top Selling Produce{" "}
                <span className="text-sm text-blue-500 cursor-pointer">
                  See Details
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th className="p-2">Product</th>
                    <th className="p-2">Price</th>
                    <th className="p-2">Quantity</th>
                    <th className="p-2">Sales</th>
                    <th className="p-2">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {topSelling.map((item, idx) => (
                    <tr key={idx} className="border-t">
                      <td className="p-2">{item.product}</td>
                      <td className="p-2">₦{item.price.toLocaleString()}</td>
                      <td className="p-2">{item.quantity} tons</td>
                      <td className="p-2">{item.sales}</td>
                      <td className="p-2">{item.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <p className="text-sm text-gray-500 mt-3 text-center">
            *This is just a sample preview. Actual crop performance will be
            calculated based on sales record and other key indicators.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProduceList;
