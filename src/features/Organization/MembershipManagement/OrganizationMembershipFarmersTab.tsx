import { Eye, Plus, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BulkUploadModal from '@/components/membership/BulkUploadModal';
import AddOrganizationFarmerDrawer from '@/features/Organization/FarmersManagement/AddOrganizationFarmerDrawer';
import { OrganizationMembershipCreateFarmer, OrganizationMembershipFarmers } from '@/services/organization';
import type { GetOrganizationMembershipsResponse, OrganizationMembershipFarmersResponse } from '@/services/organization/type';
import { UserType } from '@/utils/functions/Enums';

interface MembershipFarmerRow {
  id: string;
  fullName: string;
  farmerUserId: string;
  level: string;
  totalFarms: number;
  landSize: number;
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
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState<boolean>(false);
  const [isAddFarmerOpen, setIsAddFarmerOpen] = useState<boolean>(false);
  const pageSize = 10;

  const fetchRows = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await OrganizationMembershipFarmers({
        businessCode,
        userId: membership.userId,
      });
      const { data }: { data: OrganizationMembershipFarmersResponse['data'] } = response;
      setRows(
        data.map((row) => ({
          id: String(row.id),
          fullName: row.fullName,
          farmerUserId: row.farmerUserId,
          level: row.level,
          totalFarms: row.totalFarms,
          landSize: row.landSize,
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
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => setIsBulkUploadOpen(true)}
          className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[14px] text-[#686868] hover:bg-[#f9fafb]"
        >
          <Upload className="h-4 w-4" />
          Bulk upload
        </button>
        <button
          type="button"
          onClick={() => setIsAddFarmerOpen(true)}
          className="inline-flex items-center gap-2 rounded-[14px] border border-[#059669] bg-[#059669] px-4 py-2 text-[14px] text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
        >
          <Plus className="h-4 w-4" />
          Add farmer
        </button>
      </div>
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

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onSuccess={() => {
          void fetchRows();
        }}
        businessCode={businessCode}
        membershipIds={[String(membership.id)]}
      />

      <AddOrganizationFarmerDrawer
        isOpen={isAddFarmerOpen}
        onClose={() => setIsAddFarmerOpen(false)}
        onSuccess={() => {
          setIsAddFarmerOpen(false);
          void fetchRows();
        }}
        businessCode={businessCode}
        submitFarmer={(payload) =>
          OrganizationMembershipCreateFarmer({
            businessCode,
            userType: UserType.FARMER,
            userId: membership.userId,
            payload,
          })}
      />
    </div>
  );
};

export default OrganizationMembershipFarmersTab;
