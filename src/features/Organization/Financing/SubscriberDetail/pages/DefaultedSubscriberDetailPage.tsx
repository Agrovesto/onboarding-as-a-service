import { Bell } from 'lucide-react';
import React from 'react';

import { OUTLINE_ACTION_CLASS } from '../components/subscriberDetailActionStyles';
import SubscriberDetailHeaderCard from '../components/SubscriberDetailHeaderCard';
import SubscriberDetailTabbedSection from '../components/SubscriberDetailTabbedSection';
import { useDefaultSubscriberActions } from '../hooks/useDefaultSubscriberActions';
import type { OrganizationStatusDetailPageProps } from '../types/subscriberDetailTypes';

/**
 * Organization subscriber detail for defaulted status (reminder + escalate actions).
 */
const DefaultedSubscriberDetailPage: React.FC<OrganizationStatusDetailPageProps> = ({
  detail,
  detailContext,
  statusConfig,
}) => {
  const { subscriberName, packageName, businessCode, organizationCode, subscriptionId } =
    detailContext;

  const { isSendingReminder, handleSendReminder, handleEscalateCase } = useDefaultSubscriberActions({
    businessCode,
    organizationCode,
    subscriptionId,
  });

  const actions = (
    <>
      <button
        type="button"
        onClick={() => void handleSendReminder()}
        disabled={isSendingReminder}
        className={OUTLINE_ACTION_CLASS}
      >
        <Bell className="h-4 w-4" />
        {isSendingReminder ? 'Sending…' : 'Send Reminder'}
      </button>
      <button type="button" onClick={handleEscalateCase} className={OUTLINE_ACTION_CLASS}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3.34961 14C3.36224 12.8429 3.36212 11.7027 3.35741 10.6139M3.35741 10.6139C3.34168 6.97427 3.27485 3.9079 3.46284 2.69514C3.70707 1.11959 6.26168 2.55329 9.31321 3.73228L10.6882 4.32486C11.7002 4.761 13.1455 5.53568 12.5105 6.44056C12.2489 6.81333 11.7063 7.23973 10.7047 7.71133L3.35741 10.6139Z"
            stroke="#686868"
            strokeWidth="0.866667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Escalate Case
      </button>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <SubscriberDetailHeaderCard
        subscriberName={subscriberName}
        detail={detail}
        packageName={packageName}
        metaFields={statusConfig.metaFields}
        actions={actions}
      />

      <SubscriberDetailTabbedSection detail={detail} tabIds={statusConfig.detailTabs} />
    </div>
  );
};

export default DefaultedSubscriberDetailPage;
