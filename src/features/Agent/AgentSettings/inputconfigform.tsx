import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import settingsApis from "@/services/admin/settings/settingsApi";
import toast from "react-hot-toast";

// Custom toggle switch
const ToggleSwitch = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
}) => (
  <label className="flex items-center justify-between w-full gap-2 cursor-pointer select-none">
    <span className="text-gray-800 font-medium text-sm sm:text-base">{label}</span>
    <div className="relative inline-flex items-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <div
        className={`w-10 h-5 rounded-full transition-colors duration-200 ${
          checked ? "bg-green-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        ></span>
      </div>
    </div>
  </label>
);

interface InputConfigStep {
  subscriptionConfig: any;
  disbursementConfig: any;
  repaymentConfig: any;
  bundleEnabled: boolean;
  isEnabled: boolean;
  configurationCode: string;
  configurationName: string;
}

const AddInputConfig = ({
  onClose,
  refreshConfig,
}: {
  onClose: () => void;
  refreshConfig: () => void;
}) => {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<InputConfigStep>({
    subscriptionConfig: {
      requiresEquity: false,
      equityType: "Cash",
      equityPercentage: 0,
      cooperativeContributes: false,
      organizationContributes: false,
      financialPartnerContributes: false,
      isEquityInPercentage: false,
      isEquityStaticFee: false,
      allowFarmerSelfSubscription: false,
      allowCooperativeSubscription: true,
      equityStaticFee: 0,
    },
    disbursementConfig: {
      disbursementMode: "Cash",
      disbursementTarget: "Cooperative",
      requiresApprovalForDisbursement: true,
      usesInvoiceReference: true,
    },
    repaymentConfig: {
      repaymentMode: "Cash",
      expectedRepaymentPercentage: 50,
      repaymentDurationInMonths: 4,
      allowInstallments: true,
      isRepaymentInPercentage: false,
      isRepaymentStaticFee: false,
      repaymentStaticFee: 0,
    },
    bundleEnabled: false,
    isEnabled: true,
    configurationCode: "",
    configurationName: ""
  });
const handleInputChange = (field: keyof InputConfigStep, value: any) => {
    setFormData({ ...formData, [field]: value });
  };
  const handleChange = (section: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section as keyof InputConfigStep],
        [field]: value,
      },
    }));
  };

  /** Step Indicator */
  const renderStepIndicator = () => {
    const steps = ["General", "Subscription", "Disbursement", "Repayment"];
    return (
      <div className="flex justify-between mb-6 text-center overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
        {steps.map((s, i) => (
          <div key={i} className="flex-1 min-w-[70px]">
            <div
              className={`w-8 h-8 mx-auto rounded-full text-white font-semibold flex items-center justify-center ${
                i === step ? "bg-green-600" : "bg-gray-300"
              }`}
            >
              {i + 1}
            </div>
            <span className="text-xs sm:text-sm mt-1 block">{s}</span>
          </div>
        ))}
      </div>
    );
  };

  /** Step 1: Subscription */
  const renderSubscriptionStep = () => (
    <Card className="p-4 sm:p-6 mb-4 shadow-lg flex-1 overflow-y-auto max-h-[70vh]">
      <h2 className="text-lg font-semibold mb-4">Subscription Settings</h2>
      <div className="space-y-5">
        {/* Requires Equity */}
        <div className="bg-white rounded-xl shadow-sm border p-4 sm:p-5">
          <h3 className="text-base font-semibold text-gray-800 mb-2">
            Does this configuration require farmer equity participation?
          </h3>
          <p className="text-sm text-gray-600 mb-3">
            Determines if farmers must contribute equity (cash or percentage) before receiving inputs.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleChange("subscriptionConfig", "requiresEquity", true)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                formData.subscriptionConfig.requiresEquity
                  ? "bg-green-600 text-white shadow"
                  : "bg-gray-100 text-gray-700 hover:bg-green-50"
              }`}
            >
              Yes
            </button>
            <button
              onClick={() => handleChange("subscriptionConfig", "requiresEquity", false)}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                !formData.subscriptionConfig.requiresEquity
                  ? "bg-red-600 text-white shadow"
                  : "bg-gray-100 text-gray-700 hover:bg-red-50"
              }`}
            >
              No
            </button>
          </div>
        </div>

        {/* Equity Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col">
            <span className="font-medium text-sm text-gray-700 mb-1">Equity Type</span>
            <select
              value={formData.subscriptionConfig.equityType}
              onChange={(e) =>
                handleChange("subscriptionConfig", "equityType", e.target.value)
              }
              className="border rounded-lg px-3 py-2"
            >
              <option value="Cash">Cash</option>
              <option value="Sweat">Sweat</option>
              <option value="Land">Land Ownership</option>
              <option value="Mixed">Mixed</option>
              <option value="None">None</option>
            </select>
          </label>
        </div>

        {/* Toggle: Equity in Percentage */}
<ToggleSwitch
  checked={formData.subscriptionConfig.isEquityInPercentage}
  onChange={(val) => {
    handleChange("subscriptionConfig", "isEquityInPercentage", val);

    if (val) {
      // Turn off static fee if percentage is enabled
      handleChange("subscriptionConfig", "isEquityStaticFee", false);
      handleChange("subscriptionConfig", "equityStaticFee", 0);
    } else {
      // Clear percentage value when toggled off
      handleChange("subscriptionConfig", "equityPercentage", 0);
    }
  }}
  label="Toggle if Equity is in Percentage?"
/>

{/* Show only if percentage is enabled */}
{formData.subscriptionConfig.isEquityInPercentage && (
  <label className="flex flex-col mt-3">
    <span className="font-medium text-sm text-gray-700 mb-1">Equity Percentage</span>
    <input
      type="number"
      value={formData.subscriptionConfig.equityPercentage || ""}
      onChange={(e) =>
        handleChange(
          "subscriptionConfig",
          "equityPercentage",
          parseFloat(e.target.value)
        )
      }
      className="border rounded-lg px-3 py-2 focus:outline-none focus:ring focus:ring-green-200"
      placeholder="Enter percentage (e.g. 10)"
    />
  </label>
)}

{/* Toggle: Static Fee */}
<ToggleSwitch
  checked={formData.subscriptionConfig.isEquityStaticFee}
  onChange={(val) => {
    handleChange("subscriptionConfig", "isEquityStaticFee", val);

    if (val) {
      // Turn off percentage if static fee is enabled
      handleChange("subscriptionConfig", "isEquityInPercentage", false);
      handleChange("subscriptionConfig", "equityPercentage", 0);
    } else {
      // Clear static fee value when toggled off
      handleChange("subscriptionConfig", "equityStaticFee", 0);
    }
  }}
  label="Toggle if Equity is a Static Fee?"
/>

{/* Show only if static fee is enabled */}
{formData.subscriptionConfig.isEquityStaticFee && (
  <label className="flex flex-col mt-3">
    <span className="font-medium text-sm text-gray-700 mb-1">Equity Static Fee</span>
    <input
      type="number"
      value={formData.subscriptionConfig.equityStaticFee || ""}
      onChange={(e) =>
        handleChange(
          "subscriptionConfig",
          "equityStaticFee",
          parseFloat(e.target.value)
        )
      }
      className="border rounded-lg px-3 py-2 focus:outline-none focus:ring focus:ring-green-200"
      placeholder="Enter static fee amount"
    />
  </label>
)}

      {/* 🌾 Stakeholder Contribution Settings */}
<div className="bg-white rounded-xl shadow-sm border p-5 hover:shadow-md transition-shadow mb-6">
  <h3 className="text-lg font-semibold text-gray-800 mb-1">
    Stakeholder Contribution Settings
  </h3>
  <p className="text-sm text-gray-600 mb-4">
    Specify which stakeholders contribute equity and define their contribution percentages. 
    These will be included in the overall equity split configuration.
  </p>

  {/* Contribution Toggles */}
  <div className="grid gap-3">
    <div className="flex justify-between items-center border-b pb-2">
      <label className="font-medium text-gray-700">Cooperative Contributes</label>
      <input
        type="checkbox"
        checked={formData.subscriptionConfig.cooperativeContributes}
        onChange={(e) =>
          handleChange("subscriptionConfig", "cooperativeContributes", e.target.checked)
        }
        className="h-5 w-5 accent-green-600 cursor-pointer"
      />
    </div>

    <div className="flex justify-between items-center border-b pb-2">
      <label className="font-medium text-gray-700">Organization Contributes</label>
      <input
        type="checkbox"
        checked={formData.subscriptionConfig.organizationContributes}
        onChange={(e) =>
          handleChange("subscriptionConfig", "organizationContributes", e.target.checked)
        }
        className="h-5 w-5 accent-green-600 cursor-pointer"
      />
    </div>

    <div className="flex justify-between items-center border-b pb-2">
      <label className="font-medium text-gray-700">Financial Partner Contributes</label>
      <input
        type="checkbox"
        checked={formData.subscriptionConfig.financialPartnerContributes}
        onChange={(e) =>
          handleChange("subscriptionConfig", "financialPartnerContributes", e.target.checked)
        }
        className="h-5 w-5 accent-green-600 cursor-pointer"
      />
    </div>
  </div>

  {/* Contribution Percentages */}
  <div className="mt-6">
    <h4 className="text-md font-medium text-gray-800 mb-3">
      Contribution Percentage Split (%)
    </h4>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {formData.subscriptionConfig.cooperativeContributes && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Cooperative
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={formData.subscriptionConfig.contributionSplits?.Cooperative ?? 0}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setFormData((prev) => ({
                ...prev,
                subscriptionConfig: {
                  ...prev.subscriptionConfig,
                  contributionSplits: {
                    ...prev.subscriptionConfig.contributionSplits,
                    Cooperative: val,
                  },
                  contributionSplitJson: JSON.stringify({
                    ...prev.subscriptionConfig.contributionSplits,
                    Cooperative: val,
                  }),
                },
              }));
            }}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500"
          />
        </div>
      )}

      {formData.subscriptionConfig.organizationContributes && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Organization
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={formData.subscriptionConfig.contributionSplits?.Organization ?? 0}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setFormData((prev) => ({
                ...prev,
                subscriptionConfig: {
                  ...prev.subscriptionConfig,
                  contributionSplits: {
                    ...prev.subscriptionConfig.contributionSplits,
                    Organization: val,
                  },
                  contributionSplitJson: JSON.stringify({
                    ...prev.subscriptionConfig.contributionSplits,
                    Organization: val,
                  }),
                },
              }));
            }}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500"
          />
        </div>
      )}

      {formData.subscriptionConfig.financialPartnerContributes && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Financial Partner
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={formData.subscriptionConfig.contributionSplits?.FinancialPartner ?? 0}
            onChange={(e) => {
              const val = parseFloat(e.target.value) || 0;
              setFormData((prev) => ({
                ...prev,
                subscriptionConfig: {
                  ...prev.subscriptionConfig,
                  contributionSplits: {
                    ...prev.subscriptionConfig.contributionSplits,
                    FinancialPartner: val,
                  },
                  contributionSplitJson: JSON.stringify({
                    ...prev.subscriptionConfig.contributionSplits,
                    FinancialPartner: val,
                  }),
                },
              }));
            }}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500"
          />
        </div>
      )}
    </div>
  </div>
</div>


       {/* Who Can Subscribe */}
<div className="bg-white shadow-md rounded-2xl p-6 mt-8 border border-gray-100">
  <h3 className="text-lg font-semibold text-gray-800 mb-2">Who Can Subscribe</h3>
  <p className="text-gray-500 mb-4">
    This configuration determines who is allowed to subscribe for this input financing. You can select either Farmers(self or through cooperative/agent) or Cooperatives.
  </p>

  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
    {/* Farmer */}
    <div className="flex flex-col space-y-2 bg-gray-50 rounded-xl p-4 hover:shadow-sm transition-all">
      <ToggleSwitch
        checked={formData.subscriptionConfig.allowFarmerSelfSubscription}
        onChange={(val) => handleChange("subscriptionConfig", "allowFarmerSelfSubscription", val)}
        label="Farmers Only"
      />
    </div>

    {/* Cooperative */}
    <div className="flex flex-col space-y-2 bg-gray-50 rounded-xl p-4 hover:shadow-sm transition-all">
      <ToggleSwitch
        checked={formData.subscriptionConfig.allowCooperativeSubscription}
        onChange={(val) => handleChange("subscriptionConfig", "allowCooperativeSubscription", val)}
        label="Cooperatives"
      />
    </div>
  </div>
</div>

      </div>
    </Card>
  );

  /** Steps 2–3 (Disbursement, Repayment) - similar pattern */
  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <Card className="p-4 sm:p-6 mb-4 shadow-lg flex-1 overflow-y-auto max-h-[70vh]">
            <h2 className="text-lg font-semibold mb-4">General Settings</h2>
           
            <div className="space-y-4">
              <label className="flex flex-col">
          <span className="font-medium text-sm text-gray-700 mb-1">Project Name</span>
          <input
            type="text"
            value={formData.configurationName}
             
            onChange={(e) => handleInputChange("configurationName", e.target.value)}
              
            className="border rounded-lg px-3 py-2"
          />
        </label>

        <label className="flex flex-col">
          <span className="font-medium text-sm text-gray-700 mb-1">Project Configuration Code</span>
          <input
            type="text"
            value={formData.configurationCode}
             onChange={(e) => handleInputChange("configurationCode", e.target.value)}
           
              
            className="border rounded-lg px-3 py-2"
          />
        </label>

              <ToggleSwitch
                checked={formData.bundleEnabled}
                onChange={(val) => setFormData({ ...formData, bundleEnabled: val })}
                label="Bundle Enabled"
              />
              <ToggleSwitch
                checked={formData.isEnabled}
                onChange={(val) => setFormData({ ...formData, isEnabled: val })}
                label="Is Enabled"
              />
            </div>
          </Card>
        );
      case 1:
        return renderSubscriptionStep();
          
    
      case 2:
        return (
          <Card className="p-4 sm:p-6 mb-4 shadow-lg flex-1 overflow-y-auto max-h-[70vh]">
            <h2 className="text-lg font-semibold mb-4">Disbursement Settings</h2>
            <div className="space-y-4">
              <label className="flex flex-col">
                Mode of Disbursement
                <select
                  value={formData.disbursementConfig.disbursementMode}
                  onChange={(e) =>
                    handleChange("disbursementConfig", "disbursementMode", e.target.value)
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="Cash">Cash</option>
                  <option value="Input">Input</option>
                 <option value="Both">Both</option>
                </select>
              </label>

              <label className="flex flex-col">
                Target
                <select
                  value={formData.disbursementConfig.disbursementTarget}
                  onChange={(e) =>
                    handleChange("disbursementConfig", "disbursementTarget", e.target.value)
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="Cooperative">Cooperative</option>
                  <option value="Farmer">Farmer</option>
                </select>
              </label>

              <ToggleSwitch
                checked={formData.disbursementConfig.requiresApprovalForDisbursement}
                onChange={(val) =>
                  handleChange("disbursementConfig", "requiresApprovalForDisbursement", val)
                }
                label="Toggle if disbursement requires approval"
              />
              <ToggleSwitch
                checked={formData.disbursementConfig.usesInvoiceReference}
                onChange={(val) =>
                  handleChange("disbursementConfig", "usesInvoiceReference", val)
                }
                label="Toggle if disbursement requires ReferenceCode"
              />
            </div>
          </Card>
        );
      case 3:
        return (
          <Card className="p-4 sm:p-6 mb-4 shadow-lg flex-1 overflow-y-auto max-h-[70vh]">
            <h2 className="text-lg font-semibold mb-4">Repayment Settings</h2>
            <div className="space-y-4">
              <label className="flex flex-col">
                Mode of Financing Repayment
                <select
                  value={formData.repaymentConfig.repaymentMode}
                  onChange={(e) =>
                    handleChange("repaymentConfig", "repaymentMode", e.target.value)
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="Cash">Cash</option>
                  <option value="Produce">Harvested Produce</option>
                  <option value="Both">Both</option>
                 <option value="None">No repayment</option>
                </select>
              </label>

              <label className="flex flex-col">
                Expected Repayment %
                <input
                  type="number"
                  value={formData.repaymentConfig.expectedRepaymentPercentage}
                  onChange={(e) =>
                    handleChange(
                      "repaymentConfig",
                      "expectedRepaymentPercentage",
                      parseFloat(e.target.value)
                    )
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                />
              </label>

              <label className="flex flex-col">
                Duration (months)
                <input
                  type="number"
                  value={formData.repaymentConfig.repaymentDurationInMonths}
                  onChange={(e) =>
                    handleChange(
                      "repaymentConfig",
                      "repaymentDurationInMonths",
                      parseInt(e.target.value)
                    )
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                />
              </label>

              <ToggleSwitch
                checked={formData.repaymentConfig.allowInstallments}
                onChange={(val) =>
                  handleChange("repaymentConfig", "allowInstallments", val)
                }
                label="Allow Installments"
              />
              <ToggleSwitch
                checked={formData.repaymentConfig.isRepaymentInPercentage}
                onChange={(val) =>
                  handleChange("repaymentConfig", "isRepaymentInPercentage", val)
                }
                label="Is Repayment In Percentage"
              />
              <ToggleSwitch
                checked={formData.repaymentConfig.isRepaymentStaticFee}
                onChange={(val) =>
                  handleChange("repaymentConfig", "isRepaymentStaticFee", val)
                }
                label="Is Repayment Static Fee"
              />

              <label className="flex flex-col">
                Repayment Static Fee
                <input
                  type="number"
                  value={formData.repaymentConfig.repaymentStaticFee}
                  onChange={(e) =>
                    handleChange(
                      "repaymentConfig",
                      "repaymentStaticFee",
                      parseFloat(e.target.value)
                    )
                  }
                  className="border rounded-lg px-3 py-2 mt-1"
                />
              </label>
            </div>
          </Card>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-lg w-full mx-auto bg-gray-50 p-4 sm:p-6 rounded-2xl shadow-lg flex flex-col">
      {renderStepIndicator()}

      {renderStep()}

      <div className="flex justify-between mt-4">
        {step > 0 && (
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        {step < 3 ? (
          <Button onClick={() => setStep(step + 1)}>Next</Button>
        ) : (
          <Button
            onClick={async () => {
              try {
                await settingsApis.submitOrgConfig({
                  walletProviderConfiguration: [],
                  inputFinancingConfig: [formData],
                });
                toast.success("Configuration submitted!");
                refreshConfig();
                onClose();
              } catch (error: any) {
                toast.error(error.response?.data?.message || "Unable to submit configuration");
              }
            }}
          >
            Submit Configuration
          </Button>
        )}
      </div>
    </div>
  );
};

export default AddInputConfig;
