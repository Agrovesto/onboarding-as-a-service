import { Menu, Transition } from '@headlessui/react';
import { Eye, Loader2, MoreHorizontal, PencilLine, Search, Trash2 } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';

import RemoveWithReasonModal from '@/components/ui/RemoveWithReasonModal';
import CreateOrganizationLocationDrawer from '@/features/Organization/WarehouseManagement/createLocationDrawer/CreateOrganizationLocationDrawer';
import { useAppSelector } from '@/hooks';
import { deleteSubWarehouse, getAllSubWarehouses } from '@/services/organization';
import type { DeleteSubWarehousePayload } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  computeDetailUsagePercent,
  mapSubWarehouseApiItemToRow,
  resolveDetailLocationActiveKey,
  type SubWarehouseTableRow,
} from '@/utils/warehouseLocationDetail';

const PAGE_SIZE = 10;

const AllSubWarehousesPage = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<SubWarehouseTableRow[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchText, setSearchText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SubWarehouseTableRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingRow, setEditingRow] = useState<SubWarehouseTableRow | null>(null);

  const load = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getAllSubWarehouses({
        businessCode,
        pageNumber,
        pageSize: PAGE_SIZE,
      });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load sub-warehouses.');
        setRows([]);
        return;
      }
      const raw = Array.isArray(response.data) ? response.data : [];
      setRows(
        raw
          .map((item) => mapSubWarehouseApiItemToRow(item as Record<string, unknown>))
          .filter((row) => row.id > 0),
      );
      const pages =
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : 1;
      setTotalPages(pages);
    } catch (loadError) {
      console.error('getAllSubWarehouses failed', loadError);
      setError('Unable to load sub-warehouses.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode, pageNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchText]);

  const filteredRows = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) {
      return rows;
    }
    return rows.filter((row) => {
      const haystack = [
        row.locationName,
        row.locationTypeName,
        row.assignedAgentName,
        row.locationStatus,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [rows, searchText]);

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    const start = Math.max(1, pageNumber - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    const adjustedStart = Math.max(1, end - maxButtons + 1);
    return Array.from({ length: end - adjustedStart + 1 }, (_, index) => adjustedStart + index);
  }, [pageNumber, totalPages]);

  const handleConfirmDelete = async (
    payload: DeleteSubWarehousePayload,
  ): Promise<void> => {
    if (!deleteTarget || !businessCode) {
      return;
    }
    setIsDeleting(true);
    try {
      const response = await deleteSubWarehouse(
        { businessCode, id: deleteTarget.id },
        payload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to remove sub-warehouse.');
        return;
      }
      toast.success(response.message || 'Removed.');
      setDeleteTarget(null);
      await load();
    } catch (deleteError) {
      console.error(deleteError);
      toast.error('Failed to remove sub-warehouse.');
    } finally {
      setIsDeleting(false);
    }
  };

  const openViewDetails = (row: SubWarehouseTableRow): void => {
    void navigate(`/organization/warehouse/sub-location/${row.id}?detailTab=overview`, {
      state: { locationName: row.locationName, from: 'subWarehousesList' },
    });
  };

  return (
    <div className="w-full mb-10 lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
          <Link
            to="/organization/warehouse?tab=overview"
            className="text-[#686868] hover:text-[#059669]"
          >
            Warehouse Management
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">All sub-warehouses</span>
        </div>
      </div>

      <div className="p-4">
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-[14px] leading-relaxed text-[#686868]">
            View and manage all sub-warehouses across your organization.
          </p>
          <div className="flex w-full min-w-0 items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-2 sm:max-w-[320px]">
            <Search className="h-4 w-4 shrink-0 text-[#b0b0b0]" />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search sub-warehouses"
              className="min-w-0 flex-1 text-[13px] text-[#686868] outline-none placeholder:text-[#b0b0b0]"
            />
          </div>
        </div>

        <div className="rounded-[16px] border border-[#efeff3] bg-white p-4 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-16 text-[14px] text-[#686868]">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading sub-warehouses…
            </div>
          )}

          {!loading && error && (
            <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#efeff3] bg-[#fafafa] text-[12px] font-semibold uppercase tracking-wide text-[#686868]">
                      <th className="px-3 py-3">S/n</th>
                      <th className="px-3 py-3">Name</th>
                      <th className="px-3 py-3">Type</th>
                      <th className="px-3 py-3">Assigned Agent</th>
                      <th className="px-3 py-3">Capacity</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-10 text-center text-[#686868]">
                          No sub-warehouses match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row, index) => {
                        const usage = computeDetailUsagePercent(row.capacity, row.stockLevel);
                        const capacityLabel =
                          row.capacity > 0
                            ? `${row.stockLevel.toLocaleString('en-NG')}/${row.capacity.toLocaleString('en-NG')} MT`
                            : '—';
                        const activeKey = resolveDetailLocationActiveKey(row.locationStatus);
                        return (
                          <tr key={row.id} className="border-b border-[#f3f4f6]">
                            <td className="px-3 py-3 text-[#686868]">
                              {(pageNumber - 1) * PAGE_SIZE + index + 1}
                            </td>
                            <td className="max-w-[200px] truncate px-3 py-3 font-medium text-[#1e1e1e]">
                              {row.locationName}
                            </td>
                            <td className="px-3 py-3 text-[#686868]">{row.locationTypeName}</td>
                            <td className="px-3 py-3 text-[#1e1e1e]">{row.assignedAgentName}</td>
                            <td className="min-w-[180px] px-3 py-3">
                              <div className="mb-1 flex justify-between text-[11px] text-[#686868]">
                                <span />
                                <span>{usage}%</span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-[#efeff3]">
                                <div
                                  className="h-full rounded-full bg-[#059669]"
                                  style={{ width: `${usage}%` }}
                                />
                              </div>
                              <p className="mt-1 text-[11px] text-[#686868]">{capacityLabel}</p>
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${
                                  activeKey === 'active'
                                    ? 'bg-[#E8F6ED] text-[#059669]'
                                    : 'bg-[#E9E9E9] text-[#6A6A6A]'
                                }`}
                              >
                                <span className="text-[8px]">●</span>
                                {activeKey === 'active' ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right">
                              <Menu as="div" className="relative inline-block text-left">
                                <Menu.Button
                                  type="button"
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e4e4e6] bg-white text-[#686868] hover:bg-[#fafafa]"
                                  aria-label="Row actions"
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
                                  <Menu.Items className="absolute right-0 z-20 mt-1 w-48 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">
                                    <Menu.Item>
                                      {({ focus }) => (
                                        <button
                                          type="button"
                                          onClick={() => openViewDetails(row)}
                                          className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#1e1e1e] ${
                                            focus ? 'bg-[#f6f6f6]' : ''
                                          }`}
                                        >
                                          <Eye className="h-4 w-4" />
                                          View Details
                                        </button>
                                      )}
                                    </Menu.Item>
                                    <Menu.Item>
                                      {({ focus }) => (
                                        <button
                                          type="button"
                                          onClick={() => setEditingRow(row)}
                                          className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#1e1e1e] ${
                                            focus ? 'bg-[#f6f6f6]' : ''
                                          }`}
                                        >
                                          <PencilLine className="h-4 w-4" />
                                          Edit
                                        </button>
                                      )}
                                    </Menu.Item>
                                    <Menu.Item>
                                      {({ focus }) => (
                                        <button
                                          type="button"
                                          onClick={() => setDeleteTarget(row)}
                                          className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#dc2626] ${
                                            focus ? 'bg-[#fef2f2]' : ''
                                          }`}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                          Remove
                                        </button>
                                      )}
                                    </Menu.Item>
                                  </Menu.Items>
                                </Transition>
                              </Menu>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
                    className="rounded-[10px] border border-[#e4e4e6] px-3 py-1.5 text-[13px] text-[#686868] disabled:opacity-40"
                  >
                    Prev
                  </button>
                  {pageNumbers.map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setPageNumber(page)}
                      className={`min-w-[36px] rounded-[10px] px-2 py-1.5 text-[13px] ${
                        page === pageNumber
                          ? 'bg-[#059669] font-medium text-white'
                          : 'border border-[#e4e4e6] text-[#686868] hover:bg-[#fafafa]'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={pageNumber >= totalPages}
                    onClick={() => setPageNumber((current) => Math.min(totalPages, current + 1))}
                    className="rounded-[10px] border border-transparent bg-[#059669] px-3 py-1.5 text-[13px] font-medium text-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {businessCode && editingRow ? (
        <CreateOrganizationLocationDrawer
          isOpen
          onClose={() => setEditingRow(null)}
          onSuccess={() => {
            setEditingRow(null);
            void load();
          }}
          businessCode={businessCode}
          variant="warehouse"
          mode="edit"
          locationId={editingRow.id}
          submitVariant="subWarehouse"
        />
      ) : null}

      <RemoveWithReasonModal
        isOpen={deleteTarget != null}
        title="Remove sub-warehouse"
        description={`Remove sub-warehouse "${deleteTarget?.locationName ?? ''}"? This action cannot be undone.`}
        reasonPlaceholder="Why is this sub-warehouse being removed?"
        isSubmitting={isDeleting}
        onCancel={() => {
          if (isDeleting) {
            return;
          }
          setDeleteTarget(null);
        }}
        onConfirm={(payload) => void handleConfirmDelete(payload)}
      />
    </div>
  );
};

export default AllSubWarehousesPage;
