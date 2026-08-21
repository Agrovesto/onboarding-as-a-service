import { Loader2 } from 'lucide-react';
import type { UIEvent } from 'react';

import type { AssignAgentLocationRole } from './AssignAgentToLocationModal';

import type { GetAgentsResponse } from '@/services/organization/type';

type AgentListRow = GetAgentsResponse['data'][number];

const LOCATION_AGENT_ROLE_OPTIONS: ReadonlyArray<{
  value: AssignAgentLocationRole;
  label: string;
}> = [
  { value: 'primary', label: 'Primary Agent' },
  { value: 'supporting', label: 'Supporting Agent' },
];

export interface AssignAgentToWarehouseFormProps {
  agents: AgentListRow[];
  listLoading: boolean;
  listLoadingMore: boolean;
  agentsHasMore: boolean;
  listError: string | null;
  selectedAgentUserId: string;
  onSelectedAgentUserIdChange: (userId: string) => void;
  selectedLocationRole: AssignAgentLocationRole | '';
  onSelectedLocationRoleChange: (role: AssignAgentLocationRole | '') => void;
  onAgentListScroll: (event: UIEvent<HTMLDivElement>) => void;
}

function resolveAgentUserId(row: AgentListRow): string {
  return row.userId.trim();
}

const selectFieldClass =
  'w-full appearance-none rounded-[12px] border border-[#E4E4E6] bg-white px-4 py-3 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669] disabled:cursor-not-allowed disabled:opacity-60';

const AssignAgentToWarehouseForm = ({
  agents,
  listLoading,
  listLoadingMore,
  agentsHasMore,
  listError,
  selectedAgentUserId,
  onSelectedAgentUserIdChange,
  selectedLocationRole,
  onSelectedLocationRoleChange,
  onAgentListScroll,
}: AssignAgentToWarehouseFormProps) => {
  const assignableAgents = agents.filter((row) => resolveAgentUserId(row) !== '');

  return (
    <div className="space-y-4 border-t border-[#e4e4e6] bg-[#fcfcfc] p-4">
      <div>
        <label
          htmlFor="warehouse-assign-agent-list"
          className="mb-2 block text-[14px] font-medium text-[#1e1e1e]"
        >
          Select Agent
        </label>
        <div
          id="warehouse-assign-agent-list"
          className="max-h-56 overflow-y-auto rounded-[12px] border border-[#E4E4E6] bg-white"
          onScroll={onAgentListScroll}
        >
          {listLoading && assignableAgents.length === 0 ? (
            <div className="flex items-center gap-2 p-4 text-[13px] text-[#686868]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading agents…
            </div>
          ) : null}
          {!listLoading && listError ? (
            <p className="p-4 text-[13px] text-[#D14343]">{listError}</p>
          ) : null}
          {!listLoading && !listError && assignableAgents.length === 0 ? (
            <p className="p-4 text-center text-[13px] text-[#686868]">No agents available.</p>
          ) : null}
          {!listError &&
            assignableAgents.map((row) => {
              const userId = resolveAgentUserId(row);
              const selected = selectedAgentUserId === userId;
              return (
                <button
                  key={row.agentId}
                  type="button"
                  onClick={() => onSelectedAgentUserIdChange(userId)}
                  className={`flex w-full flex-col items-start gap-0.5 border-b border-[#efeff3] px-3 py-3 text-left text-[13px] last:border-b-0 hover:bg-[#f1f1f3] ${selected ? 'bg-[#ecfdf5]' : ''}`}
                >
                  <span className="font-medium text-[#1e1e1e]">{row.name}</span>
                  <span className="text-[#686868]">
                    ID {row.agentId}
                    {row.userId ? ` · ${row.userId}` : ''}
                  </span>
                </button>
              );
            })}
          {listLoadingMore ? (
            <div className="flex items-center justify-center gap-2 px-3 py-3 text-[13px] text-[#686868]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading more…
            </div>
          ) : null}
          {!listLoading && !listLoadingMore && !agentsHasMore && assignableAgents.length > 0 ? (
            <div className="px-3 py-2 text-center text-[12px] text-[#9ca3af]">End of list</div>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor="warehouse-assign-agent-role"
          className="mb-2 block text-[14px] font-medium text-[#1e1e1e]"
        >
          Role
        </label>
        <select
          id="warehouse-assign-agent-role"
          value={selectedLocationRole}
          onChange={(e) =>
            onSelectedLocationRoleChange(e.target.value as AssignAgentLocationRole | '')
          }
          className={selectFieldClass}
        >
          <option value="">Select</option>
          {LOCATION_AGENT_ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default AssignAgentToWarehouseForm;
