import { Menu, Transition } from '@headlessui/react';
import { CirclePlus, Loader2, MoreHorizontal, PencilLine, Trash2 } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import RemoveWithReasonModal from '@/components/ui/RemoveWithReasonModal';
import TableExportMenu from '@/components/ui/TableExportMenu';
import TablePagination from '@/components/ui/TablePagination';
import LocationInventoryDrawer from '@/features/Organization/WarehouseManagement/locationDetail/LocationInventoryDrawer';
import { deleteLocationInventory, getLocationInventory } from '@/services/organization';
import type {
  DeleteLocationInventoryPayload,
  GetLocationInventoryResponse,
} from '@/services/organization/type';
import {
  CLIENT_TABLE_EXPORT_OPTIONS,
  type ClientTableExportFormat,
} from '@/utils/clientTableExportOptions';
import {
  exportInventoryRowsToCsv,
  formatInventoryOwnerLabel,
} from '@/utils/warehouseInventoryExport';
import { formatWarehouseDetailDate } from '@/utils/warehouseLocationDetail';

export interface LocationDetailInventoryTabProps {
  businessCode: string;
  locationId: number;
}

type InventoryRow = GetLocationInventoryResponse['data'][number];

type InventoryDrawerState = { mode: 'add' } | { mode: 'edit'; row: InventoryRow };

const PAGE_SIZE = 10;

const LocationDetailInventoryTab = ({
  businessCode,
  locationId,
}: LocationDetailInventoryTabProps) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [inventoryDrawer, setInventoryDrawer] = useState<InventoryDrawerState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getLocationInventory({
        businessCode,
        id: locationId,
        pageNumber,
        pageSize: PAGE_SIZE,
      });
      if (!res.succeeded) {
        setError(res.message || 'Unable to load inventory.');
        setRows([]);
        return;
      }
      setRows(Array.isArray(res.data) ? res.data : []);
      const tp =
        typeof res.totalPages === 'number' && res.totalPages > 0 ? res.totalPages : 1;
      setTotalPages(tp);
    } catch (e) {
      console.error('getLocationInventory failed', e);
      setError('Unable to load inventory.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode, locationId, pageNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async (format: ClientTableExportFormat): Promise<void> => {
    if (rows.length === 0) {
      toast.error('Nothing to export on this page.');
      return;
    }

    const fileLabel = String(locationId);

    if (format === 'pdf') {
      setExporting(true);
      try {
        const { exportInventoryRowsToPdf } = await import('@/utils/warehouseInventoryExport');
        exportInventoryRowsToPdf(rows, fileLabel);
        toast.success('Export downloaded.');
      } catch (exportError) {
        console.error('Failed to export inventory PDF', exportError);
        toast.error('Failed to export inventory.');
      } finally {
        setExporting(false);
      }
      return;
    }

    exportInventoryRowsToCsv(rows, fileLabel);
    toast.success('Export downloaded.');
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
    <div className="rounded-[16px] border border-[#efeff3] bg-white p-4 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <TableExportMenu
          options={CLIENT_TABLE_EXPORT_OPTIONS}
          onExport={(format) => void handleExport(format)}
          exporting={exporting}
          className="inline-flex items-center gap-2 rounded-[14px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa] disabled:opacity-50"
        />
        <button
          type="button"
          onClick={() => setInventoryDrawer({ mode: 'add' })}
          className="inline-flex items-center gap-2 rounded-[14px] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white shadow-[0px_1px_2px_0px_rgba(12,156,111,0.48)] hover:bg-[#047857]"
        >
          <CirclePlus className="h-4 w-4" />
          Add Inventory
        </button>
      </div>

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
                  <th className="px-3 py-3 font-medium ">S/n</th>
                  <th className="px-3 py-3 font-medium ">SKU Code</th>
                  <th className="px-3 py-3 font-medium ">Batch Number</th>
                  <th className="px-3 py-3 font-medium ">Owner</th>
                  <th className="px-3 py-3 font-medium ">Type</th>
                  <th className="px-3 py-3 font-medium ">Quantity</th>
                  <th className="px-3 py-3 font-medium ">Storage Date</th>
                  <th className="px-3 py-3 font-medium ">Expiry Date</th>
                  <th className="px-3 py-3 font-medium ">Quality Grade</th>
                  <th className="px-3 py-3 text-right font-medium ">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-3 py-10 text-center text-[#686868]">
                      No inventory records for this location.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={row.id} className="border-b border-[#f3f4f6]">
                      <td className="px-3 py-3 font-medium text-[#686868]">
                        {(pageNumber - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#686868]">{row.productCode}</td>
                      <td className="px-3 py-3 text-[#686868]">{row.batchNumber}</td>
                      <td className="px-3 py-3 text-[#686868]">
                        {formatInventoryOwnerLabel(row.inventoryOwner)}
                      </td>
                      <td className="px-3 py-3 text-[#686868]">{row.quantityType}</td>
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
                                    onClick={() => setInventoryDrawer({ mode: 'edit', row })}
                                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#1e1e1e] ${focus ? 'bg-[#f6f6f6]' : ''}`}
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
                                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#dc2626] ${focus ? 'bg-[#fef2f2]' : ''}`}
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

          <TablePagination
            pageNumber={pageNumber}
            totalPages={totalPages}
            onPageChange={setPageNumber}
            variant="numbered"
            showEllipsis={false}
            className="mt-4"
          />
        </>
      )}

      {inventoryDrawer ? (
        <LocationInventoryDrawer
          mode={inventoryDrawer.mode}
          isOpen
          businessCode={businessCode}
          locationId={locationId}
          initialRow={inventoryDrawer.mode === 'edit' ? inventoryDrawer.row : null}
          onClose={() => setInventoryDrawer(null)}
          onSuccess={async () => {
            setInventoryDrawer(null);
            await load();
          }}
        />
      ) : null}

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

export default LocationDetailInventoryTab;
