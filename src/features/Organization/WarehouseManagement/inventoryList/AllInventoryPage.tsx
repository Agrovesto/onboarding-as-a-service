import { Menu, Transition } from '@headlessui/react';
import { Loader2, MoreHorizontal, PencilLine, Search, Trash2 } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { Export_Icon } from '@/components/iconSvgs';
import RemoveWithReasonModal from '@/components/ui/RemoveWithReasonModal';
import { useAppSelector } from '@/hooks';
import { deleteLocationInventory, getAllOrganizationInventory } from '@/services/organization';
import type {
  DeleteLocationInventoryPayload,
  GetLocationInventoryResponse,
} from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  exportInventoryRowsToCsv,
  formatInventoryOwnerLabel,
  inferInventoryOwnerType,
} from '@/utils/warehouseInventoryExport';
import { formatWarehouseDetailDate } from '@/utils/warehouseLocationDetail';

type InventoryRow = GetLocationInventoryResponse['data'][number];

const PAGE_SIZE = 10;

const AllInventoryPage = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchText, setSearchText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<InventoryRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getAllOrganizationInventory({
        businessCode,
        pageNumber,
        pageSize: PAGE_SIZE,
      });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load inventory.');
        setRows([]);
        return;
      }
      setRows(Array.isArray(response.data) ? response.data : []);
      const pages =
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : 1;
      setTotalPages(pages);
    } catch (loadError) {
      console.error('getAllOrganizationInventory failed', loadError);
      setError('Unable to load inventory.');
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
        row.productCode,
        row.batchNumber,
        row.inventoryOwner ?? '',
        row.quantityType,
        row.qualityGrade,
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

  const handleExport = (): void => {
    if (filteredRows.length === 0) {
      toast.error('Nothing to export.');
      return;
    }
    exportInventoryRowsToCsv(filteredRows, 'all-organization');
    toast.success('Export started.');
  };

  const handleConfirmDelete = async (
    payload: DeleteLocationInventoryPayload,
  ): Promise<void> => {
    if (!businessCode || !deleteTarget) {
      return;
    }
    setIsDeleting(true);
    try {
      const response = await deleteLocationInventory(
        { businessCode, id: deleteTarget.id },
        payload,
      );
      if (!response.succeeded) {
        toast.error(response.message || 'Failed to remove inventory.');
        return;
      }
      toast.success(response.message || 'Inventory removed.');
      setDeleteTarget(null);
      await load();
    } catch (deleteError) {
      console.error('deleteLocationInventory failed', deleteError);
      toast.error('Failed to remove inventory.');
    } finally {
      setIsDeleting(false);
    }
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
          <span className="font-medium text-[#059669]">All inventory</span>
        </div>
      </div>

      <div className="p-4">
        <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-xl text-[14px] leading-relaxed text-[#686868]">
            View inventory records across all warehouse locations.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]"
            >
              <Export_Icon />
              Export
            </button>
            <div className="flex w-full min-w-0 items-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-3 py-2 sm:max-w-[280px]">
              <Search className="h-4 w-4 shrink-0 text-[#b0b0b0]" />
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search inventory"
                className="min-w-0 flex-1 text-[13px] text-[#686868] outline-none placeholder:text-[#b0b0b0]"
              />
            </div>

          </div>
        </div>

        <div className="rounded-[16px] border border-[#efeff3] bg-white p-4 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-16 text-[14px] text-[#686868]">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading inventory…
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
                <table className="w-full min-w-[960px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#efeff3] bg-[#fafafa] text-[13px] font-medium text-[#686868]">
                      <th className="px-3 py-3 font-medium">S/n</th>
                      <th className="px-3 py-3 font-medium">SKU Code</th>
                      <th className="px-3 py-3 font-medium">Batch Number</th>
                      <th className="px-3 py-3 font-medium">Owner</th>
                      <th className="px-3 py-3 font-medium">Type</th>
                      <th className="px-3 py-3 font-medium">Quantity</th>
                      <th className="px-3 py-3 font-medium">Storage Date</th>
                      <th className="px-3 py-3 font-medium">Expiry Date</th>
                      <th className="px-3 py-3 font-medium">Quality Grade</th>
                      <th className="px-3 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-3 py-10 text-center text-[#686868]">
                          No inventory records match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row, index) => (
                        <tr key={row.id} className="border-b border-[#f3f4f6]">
                          <td className="px-3 py-3 font-medium text-[#686868]">
                            {(pageNumber - 1) * PAGE_SIZE + index + 1}
                          </td>
                          <td className="px-3 py-3 font-medium text-[#686868]">{row.productCode}</td>
                          <td className="px-3 py-3 text-[#686868]">{row.batchNumber}</td>
                          <td className="px-3 py-3 text-[#686868]">
                            {formatInventoryOwnerLabel(row.inventoryOwner)}
                          </td>
                          <td className="px-3 py-3 text-[#686868]">
                            {inferInventoryOwnerType(row.inventoryOwner)}
                          </td>
                          <td className="px-3 py-3 text-[#686868]">
                            {row.quantity.toLocaleString('en-NG')} {row.quantityType}
                          </td>
                          <td className="px-3 py-3 text-[#686868]">
                            {formatWarehouseDetailDate(row.storageDate)}
                          </td>
                          <td className="px-3 py-3 text-[#686868]">
                            {formatWarehouseDetailDate(row.expiryDate)}
                          </td>
                          <td className="px-3 py-3 font-medium text-[#686868]">{row.qualityGrade}</td>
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
                                <Menu.Items className="absolute right-0 z-20 mt-1 w-44 origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">
                                  <Menu.Item>
                                    {({ focus }) => (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toast('Edit inventory is available from the location detail page.')
                                        }
                                        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#1e1e1e] ${focus ? 'bg-[#f6f6f6]' : ''
                                          }`}
                                      >
                                        <PencilLine className="h-4 w-4" />
                                        View / Edit
                                      </button>
                                    )}
                                  </Menu.Item>
                                  <Menu.Item>
                                    {({ focus }) => (
                                      <button
                                        type="button"
                                        onClick={() => setDeleteTarget(row)}
                                        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#dc2626] ${focus ? 'bg-[#fef2f2]' : ''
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
                      ))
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
                      className={`min-w-[36px] rounded-[10px] px-2 py-1.5 text-[13px] ${page === pageNumber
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

      <RemoveWithReasonModal
        isOpen={deleteTarget != null}
        title="Remove inventory"
        description={`Remove inventory record "${deleteTarget?.productCode ?? ''}"${
          deleteTarget?.batchNumber ? ` (batch ${deleteTarget.batchNumber})` : ''
        }? This action cannot be undone.`}
        reasonPlaceholder="Why is this inventory being removed?"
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

export default AllInventoryPage;
