import { Menu, Transition } from '@headlessui/react';
import { Ban, Eye, MoreHorizontal } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AppTable, { AppTableColumn } from '@/components/ui/AppTable';
import DeactivateUserModal from '@/features/Organization/MembershipManagement/DeactivateUserModal';
import { getAgents } from '@/services/organization';
import type {
  GetAgentsResponse,
  GetOrganizationMembershipsResponse,
} from '@/services/organization/type';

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

  // Deactivation Modal State
  const [selectedAgent, setSelectedAgent] = useState<MembershipAgentRow | null>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);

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
          hubLocation: row.state && row.lga ? `${row.state}, ${row.lga}` : '-',
          farmersAssigned: row.subscribers ?? 0,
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

  const handleOpenDeactivateModal = (agent: MembershipAgentRow) => {
    setSelectedAgent(agent);
    setIsDeactivateModalOpen(true);
  };

  const columns: AppTableColumn<MembershipAgentRow>[] = [
    {
      key: 'agentId',
      header: 'Agent ID',
      accessor: 'agentId',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'agentName',
      header: 'Agent Name',
      accessor: 'agentName',
      cellClassName: 'text-[#1e1e1e]',
    },
    {
      key: 'hubLocation',
      header: 'Hub / Location',
      accessor: 'hubLocation',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'farmersAssigned',
      header: 'Farmers Assigned',
      accessor: 'farmersAssigned',
      cellClassName: 'text-[#686868]',
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'text-[#686868]',
      render: (row) =>
        row.status !== '-' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-medium text-[#047857]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" />
            {row.status}
          </span>
        ) : (
          '-'
        ),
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
                        `/organization/membership/${membership.userId}/agents/${row.agentId}`,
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
        loadingMessage="Loading agents..."
        emptyMessage={error ?? 'No agents found.'}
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

      {selectedAgent && (
        <DeactivateUserModal
          isOpen={isDeactivateModalOpen}
          onClose={() => {
            setIsDeactivateModalOpen(false);
            setSelectedAgent(null);
          }}
          onSuccess={() => void fetchRows()}
          userId={selectedAgent.agentId}
          userName={selectedAgent.agentName}
          userType="Agent"
          businessCode={businessCode}
        />
      )}
    </div>
  );
};

export default OrganizationMembershipAgentsTab;