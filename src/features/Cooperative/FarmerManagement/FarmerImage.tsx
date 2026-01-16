/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/react-in-jsx-scope */
import { agentManagementApis } from "@/services/agent";
import { useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { X, Upload, Loader2, ArrowLeft } from "lucide-react";
import Webcam from "react-webcam";
import { useSelector } from "react-redux";
import { selectBusinessCode } from "@/states/slices/businessReducer";
import toast from "react-hot-toast";

const FarmerImage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [image, setImage] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const webcamRef = useRef<Webcam | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  //capture image from webcam
  const captureImage = () => {
    if (webcamRef.current) {
      const screenshot = webcamRef.current.getScreenshot();
      setImage(screenshot);
      setIsCameraOpen(false);
    }
  };

  // Convert Base64 to Blob for upload
  const base64ToBlob = (base64: string) => {
    const byteCharacters = atob(base64.split(",")[1]); // Decode Base64
    const byteNumbers = new Array(byteCharacters.length)
      .fill(0)
      .map((_, i) => byteCharacters.charCodeAt(i));
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: "image/png" });
  };

  // business code
  const businessCode = useSelector(selectBusinessCode);

  //remove image
  const removeImage = () => {
    setImage(null);
  };

  const uploadFarmerImage = async () => {
    if (!image) return;

    setIsLoading(true);
    try {
      const blob = base64ToBlob(image);
      console.log(blob);

      const formData = new FormData();
      formData.append("File", blob, "farmer_image.png");
      formData.append("FarmerUserId", userId as string);

      await agentManagementApis.uploadFarmerImage({ businessCode }, formData);

      toast.success("Image uploaded successfully");

      removeImage();
    } catch (error: any) {
      toast.error(error.response.data?.message || "Unable to submit data:");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:p-6 p-0 pt-2 lg:pt-0">
      <div className="flex bg-white rounded-lg p-4 gap-2 flex-col">
        <button
          onClick={() => navigate(-1)}
          className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <div className="flex justify-between items-center border-b pb-4 mb-4">
          <h2 className="lg:text-2xl font-semibold text-[24px]">
            Farmer Biometrics
          </h2>
        </div>

        <div className="flex flex-col items-center">
          {image && (
            <div className="w-24 h-24 bg-gray-300 relative rounded-full overflow-hidden">
              {image ? (
                <>
                  <div className="w-full h-full">
                    <img
                      src={image}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    onClick={removeImage}
                    className="absolute top-0 right-2 bg-red-500 text-white rounded-full p-1 z-10"
                  >
                    <X size={20} />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  No Image
                </div>
              )}
            </div>
          )}

          {/* Camera */}
          {isCameraOpen ? (
            <div className="flex flex-col items-center mt-2">
              <Webcam
                ref={webcamRef}
                screenshotFormat="image/png"
                className="w-48 h-48 border rounded-lg"
              />
              <button
                onClick={captureImage}
                className="mt-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
              >
                📸 Capture
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsCameraOpen(true)}
              className={`mt-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 ${
                isCameraOpen ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              📷 Open Camera
            </button>
          )}

          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={uploadFarmerImage}
              disabled={!image}
              className={`mt-2 px-4 py-2 bg-green-500 text-white rounded-lg cursor-pointer flex items-center gap-2 ${
                !image ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="animate-spin" size={16} />
                  Uploading...
                </span>
              ) : (
                <>
                  Submit <Upload size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerImage;
