import { Loader2 } from 'lucide-react';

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
  listError: string | null;
  selectedAgentUserId: string;
  onSelectedAgentUserIdChange: (userId: string) => void;
  selectedLocationRole: AssignAgentLocationRole | '';
  onSelectedLocationRoleChange: (role: AssignAgentLocationRole | '') => void;
}

function resolveAgentUserId(row: AgentListRow): string {
  return row.userId.trim();
}

const selectFieldClass =
  'w-full appearance-none rounded-[12px] border border-[#E4E4E6] bg-white px-4 py-3 text-[14px] text-[#1e1e1e] outline-none focus:border-transparent focus:ring-2 focus:ring-[#059669] disabled:cursor-not-allowed disabled:opacity-60';

const AssignAgentToWarehouseForm = ({
  agents,
  listLoading,
  listError,
  selectedAgentUserId,
  onSelectedAgentUserIdChange,
  selectedLocationRole,
  onSelectedLocationRoleChange,
}: AssignAgentToWarehouseFormProps) => {
  const assignableAgents = agents.filter((row) => resolveAgentUserId(row) !== '');

  return (
    <div className="space-y-4 border-t border-[#e4e4e6] bg-[#fcfcfc] p-4">
      <div>
        <label
          htmlFor="warehouse-assign-agent-select"
          className="mb-2 block text-[14px] font-medium text-[#1e1e1e]"
        >
          Select Agent
        </label>
        {listLoading ? (
          <div className="flex items-center gap-2 text-[13px] text-[#686868]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading agents…
          </div>
        ) : null}
        {!listLoading && listError ? (
          <p className="text-[13px] text-[#D14343]">{listError}</p>
        ) : null}
        {!listLoading && !listError ? (
          <select
            id="warehouse-assign-agent-select"
            value={selectedAgentUserId}
            onChange={(e) => onSelectedAgentUserIdChange(e.target.value)}
            className={selectFieldClass}
          >
            <option value="">Select</option>
            {assignableAgents.map((row) => (
              <option key={row.agentId} value={resolveAgentUserId(row)}>
                {row.name}

              </option>
            ))}
          </select>
        ) : null}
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
