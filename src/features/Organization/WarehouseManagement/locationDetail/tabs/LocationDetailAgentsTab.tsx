import { Eye, Loader2, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { getLocationAgents } from '@/services/organization';
import type { LocationAgentAssignmentRow } from '@/services/organization/type';
import { formatWarehouseDetailDate } from '@/utils/warehouseLocationDetail';

export interface LocationDetailAgentsTabProps {
  businessCode: string;
  locationId: number;
  /** Increment after assign / change / remove so this tab refetches agents. */
  agentsRefreshKey?: number;
  onChangePrimaryAgent: () => void;
  onAddSupportingAgent: () => void;
}

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

/**
 * @param status - Raw status from location-agents API.
 * @returns Whether the status should render as active (green).
 */
function isLocationAgentStatusActive(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  if (normalized === '') {
    return false;
  }
  if (
    normalized.includes('inactive') ||
    normalized.includes('suspended') ||
    normalized.includes('disabled')
  ) {
    return false;
  }
  return normalized.includes('active') || normalized === 'enabled';
}

function AgentStatusBadge({ status }: { status: string }): ReactElement {
  const label = status.trim() !== '' ? status : '—';
  const active = isLocationAgentStatusActive(status);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${active ? 'bg-[#E8F6ED] text-[#059669]' : 'bg-[#E9E9E9] text-[#6A6A6A]'
        }`}
    >
      <span className="text-[8px]">●</span>
      {label}
    </span>
  );
}

function formatAgentDisplayId(agentId: number): string {
  if (!Number.isFinite(agentId) || agentId <= 0) {
    return '—';
  }
  return `AGT-${String(agentId).padStart(3, '0')}`;
}

const LocationDetailAgentsTab = ({
  businessCode,
  locationId,
  agentsRefreshKey = 0,
  onChangePrimaryAgent,
  onAddSupportingAgent,
}: LocationDetailAgentsTabProps) => {
  const [primaryAgent, setPrimaryAgent] = useState<LocationAgentAssignmentRow | null>(null);
  const [otherAgents, setOtherAgents] = useState<LocationAgentAssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAgents = useCallback(async (): Promise<void> => {
    if (!businessCode.trim() || !Number.isFinite(locationId) || locationId <= 0) {
      setPrimaryAgent(null);
      setOtherAgents([]);
      setError('Invalid location.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getLocationAgents({ businessCode, id: locationId });
      if (!response.succeeded) {
        setPrimaryAgent(null);
        setOtherAgents([]);
        setError(
          response.message.trim() !== '' ? response.message : 'Unable to load agents.',
        );
        return;
      }
      const payload = response.data;
      setPrimaryAgent(payload?.primaryAgent ?? null);
      setOtherAgents(Array.isArray(payload?.otherAgents) ? payload.otherAgents : []);
    } catch (e) {
      console.error('getLocationAgents failed', e);
      setPrimaryAgent(null);
      setOtherAgents([]);
      setError('Unable to load agents.');
    } finally {
      setLoading(false);
    }
  }, [businessCode, locationId]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents, agentsRefreshKey]);

  const primaryName =
    primaryAgent != null && primaryAgent.name.trim() !== '' ? primaryAgent.name : '—';
  const primaryUserId =
    primaryAgent?.userId != null && primaryAgent.userId.trim() !== ''
      ? primaryAgent.userId.trim()
      : null;
  const primaryHasProfile = primaryUserId != null;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
        <Loader2 className="h-6 w-6 animate-spin" />
        Loading agents…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
        {error}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] px-[24px] py-[14px] rounded-t-[16px]">
          <h3 className="text-[14px] font-medium text-[#989898]">Primary Agent</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onChangePrimaryAgent} className={outlineBtn}>
              <RefreshCw className="h-4 w-4" />
              Change Primary Agent
            </button>
            {primaryHasProfile ? (
              <Link
                to={`/organization/agents/view-agent/${encodeURIComponent(primaryUserId)}`}
                className={outlineBtn}
              >
                <Eye className="h-4 w-4" />
                View Profile
              </Link>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start px-[24px] py-[14px]">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#efeff3] text-[20px] font-semibold text-[#686868]">
            {primaryName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="text-[13px] text-[#9a9a9a]">
              {primaryAgent != null ? formatAgentDisplayId(primaryAgent.agentId) : '—'}
            </p>
            <h4 className="text-[20px] font-semibold text-[#1e1e1e]">{primaryName}</h4>
            {primaryAgent != null ? (
              <AgentStatusBadge status={primaryAgent.status} />
            ) : (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E9E9E9] px-2 py-0.5 text-[12px] font-medium text-[#6A6A6A]">
                <span className="text-[8px]">●</span>
                —
              </span>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[12px] text-[#9ca3af]">Assigned Since</p>
                <p className="text-[14px] font-medium text-[#1e1e1e]">
                  {primaryAgent != null
                    ? formatWarehouseDetailDate(primaryAgent.assignedOn)
                    : '—'}
                </p>
              </div>
              {primaryUserId != null ? (
                <div>
                  <p className="text-[12px] text-[#9ca3af]">User ID</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">{primaryUserId}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[#F8F8F8] px-[24px] py-[14px] rounded-t-[16px]">
          <h3 className="text-[14px] font-medium text-[#989898]">Supporting Agents</h3>
          <button type="button" onClick={onAddSupportingAgent} className={outlineBtn}>
            <UserPlus className="h-4 w-4" />
            Add Supporting Agent
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#efeff3] bg-[#fafafa] text-[12px] font-semibold uppercase tracking-wide text-[#686868]">
                <th className="px-3 py-3">S/n</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Assigned Since</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {otherAgents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-10 text-center text-[#686868]">
                    No supporting agents assigned.
                  </td>
                </tr>
              ) : (
                otherAgents.map((agent, idx) => {
                  const agentUserId =
                    agent.userId != null && agent.userId.trim() !== ''
                      ? agent.userId.trim()
                      : null;
                  return (
                    <tr key={`${agent.agentId}-${idx}`} className="border-b border-[#f3f4f6]">
                      <td className="px-3 py-3 text-[#686868]">{idx + 1}</td>
                      <td className="px-3 py-3 font-medium text-[#1e1e1e]">{agent.name}</td>
                      <td className="px-3 py-3 text-[#686868]">
                        {formatWarehouseDetailDate(agent.assignedOn)}
                      </td>
                      <td className="px-3 py-3">
                        <AgentStatusBadge status={agent.status} />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {agentUserId != null ? (
                            <Link
                              to={`/organization/agents/view-agent/${encodeURIComponent(agentUserId)}`}
                              className="inline-flex items-center gap-1 text-[13px] text-[#1e1e1e] hover:text-[#059669]"
                            >
                              <Eye className="h-4 w-4" />
                              View Profile
                            </Link>
                          ) : null}
                          <button
                            type="button"
                            onClick={() =>
                              toast('Remove supporting agent: wire API when available.')
                            }
                            className="inline-flex items-center gap-1 text-[13px] text-[#dc2626] hover:underline"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default LocationDetailAgentsTab;
