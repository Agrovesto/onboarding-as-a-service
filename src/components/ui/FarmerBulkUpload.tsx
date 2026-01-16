import React, { useState } from "react";
import { API } from "@/config";

interface BulkUploadItem {
  rowNumber: number;
  fullName?: string;
  phoneNumber?: string;
  status: string;
  message: string;
  subAccountId?: number;
}

interface BulkUploadResponse {
  code: string;
  succeeded: boolean;
  message: string | null;
  data: {
    totalRows: number;
    successful: number;
    failed: number;
    message: string | null;
    errors: BulkUploadItem[]; // if backend returns row-level errors
    results: BulkUploadItem[] | null; // if backend returns success rows
  };
}

interface Props {
  businessCode: string;
  userType: string;
  organizationCode?: string;
  cooperativeId?: number;
}

const FarmerBulkUpload: React.FC<Props> = ({
  businessCode,
  cooperativeId,
  userType,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [response, setResponse] = useState<BulkUploadResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResponse(null);
      setErrorMessage(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return alert("Please select an Excel file.");

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.append("businessCode", businessCode);
      queryParams.append("userType", userType);
      queryParams.append("roleName", userType);
      queryParams.append("subAccountType", userType);
      // if (organizationCode) queryParams.append("organizationCode", organizationCode);
      if (cooperativeId)
        queryParams.append("cooperativeId", cooperativeId.toString());

      const res = await API.post<BulkUploadResponse>(
        `/api/business/bulk-upload-farmers?${queryParams.toString()}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setResponse(res.data);
    } catch (error: any) {
      console.error(error);

      const msg =
        error?.response?.data?.message ||
        "Upload failed. Please check your file and try again.";

      setErrorMessage(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 bg-white shadow rounded-md max-w-4xl mx-auto">
      <h2 className="text-lg font-semibold mb-4">Bulk Upload Farmers</h2>

      <input
        type="file"
        accept=".xlsx, .xls"
        onChange={handleFileChange}
        className="border p-2 rounded w-full mb-4"
      />

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className={`px-4 py-2 rounded text-white ${
          uploading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>
      {errorMessage && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 border border-red-300 rounded">
          <pre className="whitespace-pre-wrap">{errorMessage}</pre>
        </div>
      )}
      {response && (
        <div className="mt-6">
          <h3 className="font-semibold mb-2">Upload Summary</h3>

          <div className="grid grid-cols-3 gap-4 text-sm mb-4">
            <div className="p-3 bg-blue-50 border rounded">
              <p className="font-semibold">Total Rows</p>
              <p>{response.data.totalRows}</p>
            </div>

            <div className="p-3 bg-green-50 border rounded">
              <p className="font-semibold">Successful</p>
              <p>{response.data.successful}</p>
            </div>

            <div className="p-3 bg-red-50 border rounded">
              <p className="font-semibold">Failed</p>
              <p>{response.data.failed}</p>
            </div>
          </div>

          {response.data.errors.length > 0 && (
            <>
              <h4 className="font-semibold mb-2">Failed Records</h4>

              <table className="min-w-full border border-gray-200 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-2 py-1">Row</th>
                    <th className="border px-2 py-1">Full Name</th>
                    <th className="border px-2 py-1">Phone</th>
                    <th className="border px-2 py-1">Status</th>
                    <th className="border px-2 py-1">Message</th>
                  </tr>
                </thead>

                <tbody>
                  {response.data.errors.map((e) => (
                    <tr key={e.rowNumber} className="bg-red-100">
                      <td className="border px-2 py-1">{e.rowNumber}</td>
                      <td className="border px-2 py-1">{e.fullName || "-"}</td>
                      <td className="border px-2 py-1">
                        {e.phoneNumber || "-"}
                      </td>
                      <td className="border px-2 py-1 font-semibold text-red-600">
                        Failed
                      </td>
                      <td className="border px-2 py-1">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default FarmerBulkUpload;
