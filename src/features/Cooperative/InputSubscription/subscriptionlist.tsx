import SubscriptionListPage from "@/components/ui/subscriptionlist";
import React from "react";

const SubscriptionList: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">All Farmer Subscriptions</h1>
      <SubscriptionListPage  />
    </div>
  );
};
 
export default SubscriptionList;
