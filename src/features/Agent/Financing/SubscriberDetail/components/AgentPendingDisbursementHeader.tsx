import React from 'react';

export interface AgentPendingDisbursementHeaderProps {
  /** Display name of the subscriber. */
  subscriberName: string;
  /** Subscriber type label. */
  type: string;
  /** Enrolling agent name. */
  agent: string;
  /** Financing package name. */
  packageName: string;
  /** Formatted input release date. */
  releaseDate: string;
  /** Formatted repayment due date. */
  dueDate: string;
  /** Opens the release input package modal. */
  onReleaseInput: () => void;
}

const PRIMARY_ACTION_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#059669] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#047857] disabled:opacity-50';

/**
 * Subscriber summary header for the agent pending-disbursement detail view.
 */
const AgentPendingDisbursementHeader: React.FC<AgentPendingDisbursementHeaderProps> = ({
  subscriberName,
  type,
  agent,
  packageName,
  releaseDate,
  dueDate,
  onReleaseInput,
}) => (
  <>
    <div className="flex flex-wrap items-start justify-between gap-4 px-[24px] py-[20px]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center justify-center">
          <svg
            width="67"
            height="67"
            viewBox="0 0 67 67"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="33.5" cy="33.5" r="33.5" fill="#EFEFF3" />
            <path
              d="M29.8956 31.9975C28.8959 30.9978 28.396 29.796 28.396 28.3921C28.396 26.9882 28.8959 25.7864 29.8956 24.7867C30.8953 23.787 32.0971 23.2871 33.501 23.2871C34.9049 23.2871 36.1067 23.787 37.1064 24.7867C38.1062 25.7864 38.606 26.9882 38.606 28.3921C38.606 29.796 38.1062 30.9978 37.1064 31.9975C36.1067 32.9972 34.9049 33.4971 33.501 33.4971C32.0971 33.4971 30.8953 32.9972 29.8956 31.9975ZM23.291 43.7071V40.1336C23.291 39.4104 23.4771 38.7457 23.8494 38.1395C24.2216 37.5333 24.7162 37.0706 25.333 36.7515C26.6518 36.0922 27.9919 35.5976 29.3532 35.2679C30.7145 34.9382 32.0971 34.7734 33.501 34.7734C34.9049 34.7734 36.2875 34.9382 37.6488 35.2679C39.0102 35.5976 40.3502 36.0922 41.669 36.7515C42.2859 37.0706 42.7804 37.5333 43.1527 38.1395C43.5249 38.7457 43.711 39.4104 43.711 40.1336V43.7071H23.291Z"
              fill="#686868"
            />
          </svg>
        </div>
        <div>
          <p className="text-[13px] text-[#9ca3af]">Subscriber</p>
          <h1 className="text-[16px] font-medium text-[#1e1e1e]">{subscriberName}</h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={onReleaseInput} className={PRIMARY_ACTION_CLASS}>
          Release Input
        </button>
      </div>
    </div>

    <div className="border-t border-[#efeff3] px-[24px] py-[20px]">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <p className="text-[12px] text-[#9ca3af]">Type</p>
          <p className="text-[14px] font-medium text-[#1e1e1e]">{type}</p>
        </div>
        <div>
          <p className="text-[12px] text-[#9ca3af]">Agent</p>
          <p className="text-[14px] font-medium text-[#1e1e1e]">{agent}</p>
        </div>
        <div>
          <p className="text-[12px] text-[#9ca3af]">Package</p>
          <p className="text-[14px] font-medium text-[#1e1e1e]">{packageName}</p>
        </div>
        <div>
          <p className="text-[12px] text-[#9ca3af]">Release Date</p>
          <p className="text-[14px] font-medium text-[#1e1e1e]">{releaseDate}</p>
        </div>
        <div>
          <p className="text-[12px] text-[#9ca3af]">Due Date</p>
          <p className="text-[14px] font-medium text-[#1e1e1e]">{dueDate}</p>
        </div>
      </div>
    </div>
  </>
);

export default AgentPendingDisbursementHeader;
