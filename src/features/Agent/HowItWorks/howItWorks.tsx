/* eslint-disable react/react-in-jsx-scope */

import { useState } from "react";

const HowItWorks = () => {
   const [currentStep, setCurrentStep] = useState(0);

const steps = [
 
  {
    title: "Navigate to Warehouse Management",
    description:
      "Use the Warehouse Management to view all assigned warehouse and view input bundle packages ",
  },
   {
    title: "Navigate to Cooperative Management",
    description:
      "Here you can view all assigned cooperative, add more cooperatives, onboard farmers under each cooperatives and map farmer's farm",
  },
  {
    title: "Farmere",
    description:
      "On the farmers page you can update farmer's profile, capture farmer's image for identity verification, and capture farmer's farm coordinates",
  },
  {
    title: "Map Farm Coordinates",
    description:
      "Capture location of the farmer's plot for traceability. Use the 'Captture Coordinates' feature on the farmers page embedded in the Cooperative Management menu.",
  },
  {
    title: "Assign or Request Inputs",
    description:
      "Based on the crop season, assign required inputs (e.g., seeds, fertilizer) from the warehouse to the farmer’s profile.",
  },
  {
    title: "Visitation Log",
    description:
      "Track farming activities from pre-planting to post-harvest using activity logs or schedules.",
  },
  {
    title: "Farmer Market Record",
    description:
      "Once harvested, record farmer's sales.",
  },
   {
    title: "Input Subscription",
    description:
      "Access Farmer's subscription to input bundles, log new subscription for farmers using the 'Add New Subscription' feature. Once a farmer makes equity fee, you can confirm by click the 'Confirm Payment' feature. You can view subscription receipt",
  },
    {
    title: "Input Distribution",
    description:
      "Disburse Input to subscribed farmers.",
  },
  {
    title: "Overview",
    description:
      "Access the farmer performance dashboard to analyze trends, yield performance, and repayment status.",
  },
];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
 <div className="flex flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold mb-6 text-center">Platform Navigation Steps</h1>
      <div className="relative">
        <div className="flex justify-between mb-8">
          {steps.map((step, index) => (
            <div key={index} className="flex-1 text-center relative">
              <div
                className={`w-8 h-8 rounded-full mx-auto mb-2 ${
                  index === currentStep ? "bg-green-600 text-white" : "bg-gray-300 text-black"
                } flex items-center justify-center`}
              >
                {index + 1}
              </div>
              <div className={`text-sm ${index === currentStep ? "font-semibold" : "text-gray-500"}`}>
                {step.title}
              </div>
              {index < steps.length - 1 && (
                <div className="absolute top-4 right-0 w-full h-0.5 bg-gray-300 z-[-1]" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white shadow rounded p-4">
        <h2 className="text-xl font-semibold mb-2">{steps[currentStep].title}</h2>
        <p className="text-gray-700">{steps[currentStep].description}</p>
      </div>

      <div className="flex justify-between mt-6">
        <button
          onClick={prevStep}
          disabled={currentStep === 0}
          className="bg-gray-200 text-gray-700 px-4 py-2 rounded disabled:opacity-50"
        >
          Previous
        </button>
        <button
          onClick={nextStep}
          disabled={currentStep === steps.length - 1}
          className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default HowItWorks;
