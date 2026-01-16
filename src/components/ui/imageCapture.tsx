
import { agentManagementApis } from '@/services/agent';
import React, { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import Webcam from 'react-webcam';

interface DisbursementWithCaptureProps {
 
    farmerUserId: string;
    interestedBundleId: number;
    reference: string;
  
  businessCode: string;
  disbursementImage: string | null;
  onSubmit: (image: string | null) => void;
}


const DisbursementWithCapture: React.FC<DisbursementWithCaptureProps> = ({
    farmerUserId,
    interestedBundleId,
    reference,
  businessCode,
  disbursementImage,
  onSubmit,
}) => {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const webcamRef = useRef<Webcam>(null);
  
  const handleCapture = () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
    }
  };
  const base64ToBlob = (base64: string) => {
    const byteCharacters = atob(base64.split(",")[1]); // Decode Base64
    const byteNumbers = new Array(byteCharacters.length)
      .fill(0)
      .map((_, i) => byteCharacters.charCodeAt(i));
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: "image/png" });
  };
  const handleConfirmDisbursement = async () => {
    console.log('imgo', disbursementImage)
    if (!capturedImage) return;
    try {
      const params = {
        businessCode,
        env: import.meta.env.VITE_ENV,
      };
      const blob = base64ToBlob(capturedImage);
      const formData = new FormData();
      formData.append("farmerImage", blob, "farmer_image.png");
      formData.append("farmerUserId", farmerUserId);
      formData.append("reference",  reference);
      formData.append("interestedBundleId",  interestedBundleId.toString());

      const response = await agentManagementApis.confirmDisbursement(params, formData);
      if (response.succeeded) {
        toast.success(response.message);
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Something went wrong.');
    } finally {
      //setShowModal(false);
      setCapturedImage(null);
      onSubmit(capturedImage); // Notify parent component with the captured image
    }
  };

  const renderCaptureContent = !capturedImage ? (
    <>
      <Webcam
        audio={false}
        ref={webcamRef}
        screenshotFormat="image/jpeg"
        className="w-full rounded"
      />
      <button
        onClick={handleCapture}
        className="mt-4 bg-blue-500 text-white px-4 py-2 rounded"
      >
        Capture Image
      </button>
    </>
  ) : (
    <>
      <img src={capturedImage} alt="Captured" className="w-full rounded" />
      <div className="flex justify-between mt-4">
        <button
          onClick={handleConfirmDisbursement}
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          Submit
        </button>
        <button
          onClick={() => setCapturedImage(null)}
          className="bg-yellow-500 text-white px-4 py-2 rounded"
        >
          Retake
        </button>
      </div>
    </>
  );

  return (
   
  <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
    <div className="bg-white p-6 rounded-lg shadow-lg w-[95%] max-w-md">
      <h2 className="text-lg font-bold mb-4">Capture Farmer's Image for Disbursement</h2>
      {renderCaptureContent}
      <button
        onClick={() => onSubmit(null)}
        className="mt-4 text-red-600 underline"
      >
        Cancel
      </button>
    </div>
  </div>
);

     
 
};

export default DisbursementWithCapture;
