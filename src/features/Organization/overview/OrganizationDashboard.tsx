import React from 'react';

const OrganizationDashboard: React.FC = () => {
  return (
    <div className="w-full px-4 py-6">
      <h1 className="text-[24px] font-semibold text-[#1e1e1e] mb-2">Organization dashboard</h1>
      <p className="text-[14px] text-[#686868] mb-6">
        This is the starting point for your organization POV. Here you will be able to see key
        metrics about agents, farmers, memberships, warehouses, and financing once those
        features are implemented.
      </p>
    </div>
  );
};

export default OrganizationDashboard;

