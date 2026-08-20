import React from 'react';
import { Link } from 'react-router-dom';

export interface SubscriberDetailBreadcrumbProps {
  listPath: string;
  statusLabel: string;
  subscriberName: string;
}

/**
 * Breadcrumb trail for organization subscriber detail pages.
 */
const SubscriberDetailBreadcrumb: React.FC<SubscriberDetailBreadcrumbProps> = ({
  listPath,
  statusLabel,
  subscriberName,
}) => (
  <div className="pt-4">
    <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
      <Link to={listPath} className="text-[#686868] hover:text-[#059669]">
        Subscribers
      </Link>
      <span className="text-[#686868]">{'>'}</span>
      <span className="font-medium text-[#059669]">{statusLabel}</span>
      <span className="text-[#686868]">{'>'}</span>
      <span className="text-[#686868]">{subscriberName}</span>
    </div>
  </div>
);

export default SubscriberDetailBreadcrumb;
