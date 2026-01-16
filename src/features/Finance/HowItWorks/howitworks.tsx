/* eslint-disable react/react-in-jsx-scope */

import { useState } from "react";

const HowItWorks = () => {
   const [currentStep, setCurrentStep] = useState(0);

const steps = [
     {
    title: "Navigate to Agent Management",
    description:
      "Here you can create your agents, assign them to manage cooperatives/farmer clusters",
  },
  {
    title: "Navigate to Warehouse Management",
    description:
      "Use the Warehouse Management to add warehouse(s), after this, assign the warehouse to a manager, then record your warehouse inventories ",
  },
 
  {
    title: "Navigate to Cooperative and Farmer Management",
    description:
      "Use this to see activities of your farmers, including their farm details.",
  },
  {
    title: "Navigate to Farm Visitation",
    description:
      "Use this to monitor and create activity types your agent would track for farmers",
  },
  {
    title: "Navigate to Bundle Management",
    description:
      "Use this to create bundle plans which your farmers will subscribe to based warehouse inventories.",
  },
  {
    title: "Navigate to Input Subscription Management",
    description:
      "Use this to manage subscriptions to inputs by farmers"
  },
  {
    title: "Navigate to Input Disbursement Management",
    description:
      "Analytics of already disbursed bundles to subscribers.",
  },
  {
    title: "Overview",
    description:
      "Access all activities summary at a glance.",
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
