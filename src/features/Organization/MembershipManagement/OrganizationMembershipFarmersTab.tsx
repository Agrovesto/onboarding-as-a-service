import { Eye } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getFarmersByMembership } from '@/services/agent';
import type { GetOrganizationMembershipsResponse } from '@/services/organization/type';

interface MembershipFarmerRow {
  id: string;
  fullName: string;
  farmerUserId: string;
  level: string;
  totalFarms: number;
  landSize: number;
}

interface ApiMembershipFarmerRow {
  id?: string;
  farmerUserId?: string;
  fullName?: string;
  name?: string;
  level?: string;
  farmerLevel?: string;
  totalFarms?: number;
  totalMappedFarms?: number;
  landSize?: number;
  totalFarmSizeHectares?: number;
}

interface OrganizationMembershipFarmersTabProps {
  businessCode: string;
  membership: GetOrganizationMembershipsResponse['data'][number];
}

const OrganizationMembershipFarmersTab = ({
  businessCode,
  membership,
}: OrganizationMembershipFarmersTabProps) => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<MembershipFarmerRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 10;

  const fetchRows = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await getFarmersByMembership({
        businessCode,
        userId: membership.userId,
        pageNumber: 1,
        pageSize: 1000,
      });
      const data: ApiMembershipFarmerRow[] = Array.isArray(response.data)
        ? (response.data as ApiMembershipFarmerRow[])
        : ((response.data as unknown as { farmers?: ApiMembershipFarmerRow[] }).farmers ?? []);
      setRows(
        data.map((row) => ({
          id: String(row.id ?? row.farmerUserId ?? ''),
          fullName: String(row.fullName ?? row.name ?? 'N/A'),
          farmerUserId: String(row.farmerUserId ?? ''),
          level: String(row.level ?? row.farmerLevel ?? 'N/A'),
          totalFarms: Number(row.totalFarms ?? row.totalMappedFarms ?? 0),
          landSize: Number(row.landSize ?? row.totalFarmSizeHectares ?? 0),
        })),
      );
    } catch (err) {
      console.error('Failed to fetch membership farmers', err);
      setError('Unable to load farmers.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode, membership.userId]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(rows.length / pageSize)), [rows.length]);
  const paginated = rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  return (
    <div className="space-y-4 p-4">
      <div className="overflow-x-auto rounded-[12px] border border-[#efeff3] bg-white">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Farmer Name</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Farmer ID</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Level</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Farms</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Land Size (ha)</th>
              <th className="px-4 py-3 text-left text-[12px] text-[#686868]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {loading && (
              <tr><td colSpan={7} className="p-6 text-center text-[13px] text-[#686868]">Loading farmers...</td></tr>
            )}
            {!loading && error && (
              <tr><td colSpan={7} className="p-6 text-center text-[13px] text-[#D14343]">{error}</td></tr>
            )}
            {!loading && !error && paginated.length === 0 && (
              <tr><td colSpan={7} className="p-6 text-center text-[13px] text-[#686868]">No farmers found.</td></tr>
            )}
            {!loading && !error && paginated.map((row, index) => (
              <tr key={row.id}>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{(pageNumber - 1) * pageSize + index + 1}</td>
                <td className="px-4 py-3 text-[13px] text-[#1e1e1e]">{row.fullName}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.farmerUserId}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.level}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.totalFarms}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.landSize}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      void navigate(`/organization/membership/${membership.userId}/farmers/${row.farmerUserId}`);
                    }}
                    className="inline-flex items-center gap-2 rounded-[10px] border border-[#e8e8e8] px-3 py-2 text-[#686868] hover:bg-[#f6f6f6]"
                  >
                    <Eye className="h-4 w-4" />
                    <span className="text-[13px]">View</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" disabled={pageNumber === 1} onClick={() => setPageNumber((prev) => prev - 1)} className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:opacity-50">Prev</button>
          <span className="text-[13px] text-[#686868]">Page {pageNumber} of {totalPages}</span>
          <button type="button" disabled={pageNumber === totalPages} onClick={() => setPageNumber((prev) => prev + 1)} className="rounded-[10px] border border-[#059669] bg-[#059669] px-3 py-2 text-[13px] text-white disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
};

export default OrganizationMembershipFarmersTab;
