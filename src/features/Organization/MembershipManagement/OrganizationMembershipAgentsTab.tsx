import { MoreHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TablePagination from '@/components/ui/TablePagination';
import { getAgents } from '@/services/organization';
import type { GetAgentsResponse, GetOrganizationMembershipsResponse } from '@/services/organization/type';

interface MembershipAgentRow {
  id: string;
  agentId: string;
  agentName: string;
  hubLocation: string;
  farmersAssigned: number;
  status: string;
}

interface OrganizationMembershipAgentsTabProps {
  businessCode: string;
  membership: GetOrganizationMembershipsResponse['data'][number];
}

const OrganizationMembershipAgentsTab = ({
  businessCode,
  membership,
}: OrganizationMembershipAgentsTabProps) => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<MembershipAgentRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  
  const pageSize = 10;

  const fetchRows = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAgents({
        businessCode,
        pageNumber,
        pageSize,
      });
      const { data }: { data: GetAgentsResponse['data'] } = response;
      if (!Array.isArray(data)) {
        setError(response.message ?? 'Unable to load agents.');
        setRows([]);
        setTotalPages(1);
        return;
      }
      setRows(
        data.map((row) => ({
          id: String(row.agentId),
          agentId: row.userId ?? '-',
          agentName: row.name,
          // TODO: Update hubLocation once hub or location names are provided by API endpoint
          hubLocation: row.state && row.lga ? `${row.state}, ${row.lga}` : '-',
          farmersAssigned: row.subscribers ?? 0,
          // TODO: Update status once agent status is provided by API endpoint
          status: '-',
        })),
      );
      setTotalPages(Math.max(1, response.totalPages || 1));
    } catch (err) {
      console.error('Failed to fetch membership agents', err);
      setError('Unable to load agents.');
      setRows([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, pageNumber, pageSize]);

  useEffect(() => {
    setPageNumber(1);
  }, [membership.userId]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  return (
    <div className="space-y-4 p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3] bg-white">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Agent ID</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Agent Name</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Hub / Location</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Farmers Assigned</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Status</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {loading && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[13px] text-[#686868]">
                  Loading agents...
                </td>
              </tr>
            )}
            {!loading && error && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[13px] text-[#D14343]">
                  {error}
                </td>
              </tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[13px] text-[#686868]">
                  No agents found.
                </td>
              </tr>
            )}
            {!loading &&
              !error &&
              rows.map((row, index) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">
                    {(pageNumber - 1) * pageSize + index + 1}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">{row.agentId}</td>
                  <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{row.agentName}</td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">{row.hubLocation}</td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">{row.farmersAssigned}</td>
                  <td className="px-4 py-3 text-[13px] text-[#686868]">
                    {row.status !== '-' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-medium text-[#047857]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" />
                        {row.status}
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        void navigate(
                          `/organization/membership/${membership.userId}/agents/${row.agentId}`,
                        );
                      }}
                      className="inline-flex items-center justify-center rounded-[8px] border border-[#e8e8e8] p-2 text-[#686868] hover:bg-[#f6f6f6]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        pageNumber={pageNumber}
        totalPages={totalPages}
        onPageChange={setPageNumber}
        variant="simple"
        disabled={loading}
      />
    </div>
  );
};

export default OrganizationMembershipAgentsTab;