import { Loader2 } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';

import SubscriberDetailBreadcrumb from './SubscriberDetailBreadcrumb';

export interface OrganizationSubscriberDetailShellProps {
  listPath: string;
  statusLabel: string;
  subscriberName: string;
  isValidSubscriptionId: boolean;
  loading: boolean;
  error: string | null;
  children: React.ReactNode;
}

/**
 * Layout shell for organization subscriber detail: breadcrumb, guards, loading, and error states.
 */
const OrganizationSubscriberDetailShell: React.FC<OrganizationSubscriberDetailShellProps> = ({
  listPath,
  statusLabel,
  subscriberName,
  isValidSubscriptionId,
  loading,
  error,
  children,
}) => {
  if (!isValidSubscriptionId) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid subscription.</p>
        <Link to={listPath} className="mt-2 inline-block text-[#059669]">
          Back to Subscribers
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-20 w-full lg:mb-0">
      <SubscriberDetailBreadcrumb
        listPath={listPath}
        statusLabel={statusLabel}
        subscriberName={subscriberName}
      />

      <div className="">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading subscription…
          </div>
        ) : null}

        {!loading && error ? (
          <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
            {error}
          </div>
        ) : null}

        {!loading && !error ? children : null}
      </div>
    </div>
  );
};

export default OrganizationSubscriberDetailShell;
