import { Menu, Transition } from '@headlessui/react';
import { Ban, Eye, MoreHorizontal } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppTable, { AppTableColumn } from '@/components/ui/AppTable';
import DeactivateUserModal from '@/features/Organization/MembershipManagement/DeactivateUserModal';
import { OrganizationMembershipFarmers } from '@/services/organization';
import type {
  GetOrganizationMembershipsResponse,
  OrganizationMembershipFarmersResponse,
} from '@/services/organization/type';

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
  const [totalPages, setTotalPages] = useState<number>(1);

  // Deactivation Modal State
  const [selectedFarmer, setSelectedFarmer] = useState<MembershipFarmerRow | null>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState<boolean>(false);

  const pageSize = 10;

  const fetchRows = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await OrganizationMembershipFarmers({
        businessCode,
        userId: membership.userId,
        pageNumber,
        pageSize,
      });
      const { data }: { data: OrganizationMembershipFarmersResponse['data'] } = response;
      if (!Array.isArray(data)) {
        setError(response.message ?? 'Unable to load farmers.');
        setRows([]);
        setTotalPages(1);
        return;
      }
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
      setTotalPages(Math.max(1, response.totalPages || 1));
    } catch (err) {
      console.error('Failed to fetch membership farmers', err);
      setError('Unable to load farmers.');
      setRows([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, membership.userId, pageNumber, pageSize]);

  useEffect(() => {
    setPageNumber(1);
  }, [membership.userId]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  const handleOpenDeactivateModal = (farmer: MembershipFarmerRow) => {
    setSelectedFarmer(farmer);
    setIsDeactivateModalOpen(true);
  };

  const columns: AppTableColumn<MembershipFarmerRow>[] = [
    {
      key: 'fullName',
      header: 'Farmer Name',
      accessor: 'fullName',
      cellClassName: 'text-[#1e1e1e]',
    },
    {
      key: 'farmerUserId',
      header: 'Farmer ID',
      accessor: 'farmerUserId',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'level',
      header: 'Level',
      accessor: 'level',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'totalFarms',
      header: 'Farms',
      accessor: 'totalFarms',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'landSize',
      header: 'Land Size (ha)',
      accessor: 'landSize',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'action',
      header: 'Action',
      mobileHeaderAction: true,
      render: (row) => (
        <Menu as="div" className="relative inline-block text-left">
          <Menu.Button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center rounded-[8px] border border-[#e8e8e8] p-2 text-[#686868] transition-colors hover:bg-[#f6f6f6]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Menu.Button>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-100"
            enterFrom="transform opacity-0 scale-95"
            enterTo="transform opacity-100 scale-100"
            leave="transition ease-in duration-75"
            leaveFrom="transform opacity-100 scale-100"
            leaveTo="transform opacity-0 scale-95"
          >
            <Menu.Items className="absolute right-0 z-20 mt-1 w-40 origin-top-right rounded-[12px] border border-[#e4e4e6] bg-white p-1.5 shadow-lg ring-1 ring-black/5 focus:outline-none">
              <Menu.Item>
                {({ active }) => (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void navigate(
                        `/organization/membership/${membership.userId}/farmers/${row.farmerUserId}`,
                      );
                    }}
                    className={`${
                      active ? 'bg-[#fafafa]' : ''
                    } flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#1e1e1e] transition-colors`}
                  >
                    <Eye className="h-4 w-4 text-[#686868]" />
                    View Details
                  </button>
                )}
              </Menu.Item>

              <Menu.Item>
                {({ active }) => (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenDeactivateModal(row);
                    }}
                    className={`${
                      active ? 'bg-[#fef2f2]' : ''
                    } flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#ef4444] transition-colors`}
                  >
                    <Ban className="h-4 w-4 text-[#ef4444]" />
                    Deactivate
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Transition>
        </Menu>
      ),
    },
  ];

  return (
    <div className="p-4">
      <AppTable
        columns={columns}
        data={rows}
        rowKey={(row) => row.id}
        isLoading={loading}
        loadingMessage="Loading farmers..."
        emptyMessage={error ?? 'No farmers found.'}
        showSerialNumber
        serialNumberHeader="S/n"
        serialNumberOffset={(pageNumber - 1) * pageSize}
        pagination={{
          pageNumber,
          totalPages,
          onPageChange: setPageNumber,
          variant: 'simple',
          disabled: loading,
        }}
      />

      {selectedFarmer && (
        <DeactivateUserModal
          isOpen={isDeactivateModalOpen}
          onClose={() => {
            setIsDeactivateModalOpen(false);
            setSelectedFarmer(null);
          }}
          onSuccess={() => void fetchRows()}
          userId={selectedFarmer.farmerUserId}
          userName={selectedFarmer.fullName}
          userType="Farmer"
          businessCode={businessCode}
        />
      )}
    </div>
  );
};

export default OrganizationMembershipFarmersTab;