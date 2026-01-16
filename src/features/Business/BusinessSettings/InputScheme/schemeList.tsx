import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import settingsApis from "@/services/admin/settings/settingsApi";
import { Scheme } from "@/services/admin/settings/types";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import { ArrowLeft, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";


export default function SchemeList() {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
const [pageSize] = useState(5);
  const [pageNumber, setPageNumber] = useState(1);
  
  const navigate = useNavigate();
  const businessCode = useSelector(selectBusinessCode);
  const fetchSchemes = async () => {
    try {
         const params = {
        businessCode
      };
      const response = await settingsApis.getInputSchemes(params);
      
      setSchemes(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error("Failed to load schemes");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this scheme?")) return;
    try {
       const params = {
        businessCode,
        id: id
      };
      await settingsApis.deleteInputScheme(params);
      toast.success("Scheme deleted");
      setSchemes((prev) => prev.filter((s) => s.id !== id));
    } catch {
      toast.error("Failed to delete scheme");
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, []);
    //total pages
  const totalPages = Math.ceil(schemes?.length / pageSize);

  //handle page change
  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

// if (loading) {
//     return <p className="text-center mt-4">Loading schemes...</p>;
//   }

//   if (schemes.length === 0) {
//     return <p className="text-center mt-4">No schemes available.</p>;
//   }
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
          <h2 className="text-lg font-semibold">Input</h2>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() => navigate("/business/settings/input-config/create-input-scheme")}
          >
            <Plus size={16} /> Create Project
          </button>
        </div>
     <div className="overflow-x-auto">
      {loading ? (
            <div className="space-y-2">
              {Array.from({ length: pageSize }).map((_, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-200 animate-pulse rounded-lg h-16"
                ></div>
              ))}
            </div>
          ) : 
           schemes.length > 0 ? (
            <div className="flex justify-center items-center h-40">
              <div className="text-2xl font-semibold">No Record Found</div>
            </div>
          ): (
            <>
          <div className="space-y-2">

      <table className="min-w-full border text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 text-left">Scheme Name</th>
            <th className="p-2 text-left">Commodity</th>
            <th className="p-2 text-left">Beneficiary</th>
            <th className="p-2 text-left">Total Value</th>
            <th className="p-2 text-left">Status</th>
            <th className="p-2 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {schemes.map((scheme) => (
            <tr key={scheme.id} className="border-t">
              <td className="p-2">{scheme.schemeName}</td>
              <td className="p-2">{scheme.commodity}</td>
              <td className="p-2">{scheme.beneficiaryType}</td>
              <td className="p-2">{scheme.totalValue?.toLocaleString()}</td>
              <td className="p-2">{scheme.isActive ? "Active" : "Inactive"}</td>
              <td className="p-2 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                   onClick={() =>
                          navigate(
                            `/business/settings/input-config/edit-input-scheme/${scheme.id}`
                          )
                        }
                       
                >
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(scheme.id)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div> 
        {/* pagination */}
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={pageNumber === 1}
                onClick={() => handlePageChange(pageNumber - 1)}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink onClick={() => handlePageChange(pageNumber)}>
                {pageNumber} of {totalPages}
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                disabled={pageNumber === totalPages}
                onClick={() => handlePageChange(pageNumber + 1)}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
        </>
          )}
    </div>
    </div>
  );
}
