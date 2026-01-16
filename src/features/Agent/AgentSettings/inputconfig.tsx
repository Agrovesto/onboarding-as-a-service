import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import settingsApis from "@/services/admin/settings/settingsApi";
import toast from "react-hot-toast";
import {  OrganizationConfig } from "@/services/admin/settings/types";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, EyeIcon, PlusCircle } from "lucide-react";
import moment from "moment";
import AddInputConfig from "./inputconfigform";



const inputconfig = () => {
    
  const navigate = useNavigate();
  const [orgConfig, setOrgConfig] = useState<OrganizationConfig | null>(null);

 const [showAddModal, setShowAddModal] = useState(false);
const fetchConfig = async () => {
    try {
      const { data } = await settingsApis.getOrgConfig();
      setOrgConfig(data);
    } catch (error) {
      console.error(error);
      toast.error("Unable to fetch configuration");
    }
  };
  // Fetch organization configuration
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const { data } = await settingsApis.getOrgConfig();
        setOrgConfig(data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchConfig();
  }, []);

  
  return (
    <>
     <div className="p-6 bg-white rounded-lg shadow-md">
      <button
        onClick={() => navigate(-1)}
        className="w-fit flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-full hover:bg-green-200"
      >
        <ArrowLeft size={18} />
        Back
      </button>
        <div className="flex justify-between items-start lg:items-center mb-4 lg:flex-row flex-col gap-4">
    <h2 className="text-lg font-semibold">Input Project Configuration</h2>
         
        <button
                    className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
          onClick={() =>
                      navigate("/business/settings/input-config/input-scheme")
                    }
                  >
                    <EyeIcon size={16} /> Inputs
                  </button>
      </div>
      
      <div className="space-y-2">
    {/* <div className="min-h-screen bg-gray-50 px-6 py-10"> */}
      <div className="max-w-5xl mx-auto">
        

        <button
                    className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 font-medium rounded-lg hover:bg-green-200"
            onClick={() => setShowAddModal(true)}
                  >
                    <PlusCircle size={16} /> Add New Project
                  </button>
        {/* Existing configs */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
       {orgConfig?.inputFinancingConfig.map((config, idx) => (
  <Card key={idx} className="border rounded-2xl p-6 hover:shadow-xl transition-shadow">
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-xl font-semibold">Configuration {idx + 1} ({config.configurationName})</h2>
      {config.isEnabled ? (
        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
          Active
        </span>
      ) : (
        <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-full text-xs font-medium">
          Disabled
        </span>
      )}
    </div>

    {/* Subscription */}
    <div className="mb-4">
      <h3 className="font-medium text-gray-800 mb-2">Subscription</h3>
      <div className="flex flex-wrap gap-2 mb-2">
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          Requires Equity: {config.subscriptionConfig.requiresEquity ? "Yes" : "No"}
        </span>
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          Type: {config.subscriptionConfig.equityType}
        </span>
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          Equity %: {config.subscriptionConfig.equityPercentage}
        </span>
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          Co-op Contrib: {config.subscriptionConfig.cooperativeContributes ? "Yes" : "No"}
        </span>
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          Org Contrib: {config.subscriptionConfig.organizationContributes ? "Yes" : "No"}
        </span>
        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
          FP Contrib: {config.subscriptionConfig.financialPartnerContributes ? "Yes" : "No"}
        </span>
        {config.subscriptionConfig.contributionSplits &&
          Object.entries(config.subscriptionConfig.contributionSplits).map(([key, value]) => (
            <span key={key} className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-xs font-medium">
              {key}: {value}%
            </span>
          ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
          Allow Co-op Subscription: {config.subscriptionConfig.allowCooperativeSubscription ? "Yes" : "No"}
        </span>
        <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium">
          Allow Farmer Subscription: {config.subscriptionConfig.allowFarmerSelfSubscription ? "Yes" : "No"}
        </span>
      </div>
    </div>

    {/* Disbursement */}
    <div className="mb-4">
      <h3 className="font-medium text-gray-800 mb-2">Disbursement</h3>
      <div className="flex flex-wrap gap-2">
        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
          Mode: {config.disbursementConfig.disbursementMode}
        </span>
        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
          Target: {config.disbursementConfig.disbursementTarget}
        </span>
        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
          Approval Required: {config.disbursementConfig.requiresApprovalForDisbursement ? "Yes" : "No"}
        </span>
        <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
          Uses Invoice Ref: {config.disbursementConfig.usesInvoiceReference ? "Yes" : "No"}
        </span>
      </div>
    </div>

    {/* Repayment */}
    <div className="mb-4">
      <h3 className="font-medium text-gray-800 mb-2">Repayment</h3>
      <div className="flex flex-wrap gap-2">
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Mode: {config.repaymentConfig.repaymentMode}
        </span>
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Expected %: {config.repaymentConfig.expectedRepaymentPercentage}
        </span>
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Duration: {config.repaymentConfig.repaymentDurationInMonths} months
        </span>
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Installments: {config.repaymentConfig.allowInstallments ? "Yes" : "No"}
        </span>
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Repayment in %: {config.repaymentConfig.isRepaymentInPercentage ? "Yes" : "No"}
        </span>
        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
          Static Fee: {config.repaymentConfig.repaymentStaticFee}
        </span>
      </div>
    </div>

    {/* Extra */}
    <div className="flex flex-wrap gap-2 mt-3">
      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-medium">
        Bundle Enabled: {config.bundleEnabled ? "Yes" : "No"}
      </span>
      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-medium">
        Created On: {moment(config.createdOn).format(
                                "DD/MM/YYYY | hh:mm A"
                              )}
      </span>
    </div>
  </Card>
))}


        </div>

       
        {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-lg relative">
            <button
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 font-bold"
              onClick={() => setShowAddModal(false)}
            >
              &times;
            </button>
            <AddInputConfig
              onClose={() => setShowAddModal(false)}
              refreshConfig={fetchConfig}
            />
          </div>
        </div>
      )}
      </div>
    </div>
    </div>
    </>
  );
};

export default inputconfig;
