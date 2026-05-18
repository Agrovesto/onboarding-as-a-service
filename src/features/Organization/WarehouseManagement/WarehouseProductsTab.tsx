import { Menu, Transition } from '@headlessui/react';
import { MoreHorizontal } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';

export type ProductStatusFilter = 'all' | 'active' | 'inactive';

export interface WarehouseProductRow {
  id: string;
  productName: string;
  sku: string;
  category: string;
  unitType: string;
  seasonTag: string;
  dateCreated: string;
  status: 'active' | 'inactive';
}

export interface WarehouseProductsTabProps {
  productCategory: string;
  productStatus: ProductStatusFilter;
  productSeason: string;
}

const PAGE_SIZE = 10;

const WarehouseProductsTab = ({
  productCategory,
  productStatus,
  productSeason,
}: WarehouseProductsTabProps) => {
  const [pageNumber, setPageNumber] = useState(1);

  const rows = useMemo((): WarehouseProductRow[] => {
    return [];
  }, []);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (productStatus !== 'all' && row.status !== productStatus) {
        return false;
      }
      if (productCategory !== 'all' && row.category !== productCategory) {
        return false;
      }
      if (productSeason !== 'all' && row.seasonTag !== productSeason) {
        return false;
      }
      return true;
    });
  }, [rows, productCategory, productStatus, productSeason]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));

  const paginatedRows = useMemo(() => {
    const start = (pageNumber - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, pageNumber]);

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    const pages: number[] = [];
    let start = Math.max(1, pageNumber - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p += 1) {
      pages.push(p);
    }
    return pages;
  }, [pageNumber, totalPages]);

  const handlePageChange = (next: number): void => {
    const clamped = Math.min(Math.max(1, next), totalPages);
    setPageNumber(clamped);
  };

  return (
    <div className="rounded-[14px] border border-[#e4e4e6] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-[#fafafa]">
            <tr>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Product Name</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">SKU</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Category</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Unit Type</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Season Tag</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Date Created</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Status</th>
              <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#efeff3]">
            {paginatedRows.length === 0 && (
              <tr>
                <td className="px-4 py-12 text-center text-[13px] text-[#686868]" colSpan={9}>
                  No products yet. When catalog data is available, it will appear here.
                </td>
              </tr>
            )}
            {paginatedRows.map((row, index) => (
              <tr key={row.id} className="hover:bg-[#fafafa]">
                <td className="px-4 py-3 text-[13px] text-[#686868]">
                  {(pageNumber - 1) * PAGE_SIZE + index + 1}
                </td>
                <td className="max-w-[140px] truncate px-4 py-3 text-[13px] text-[#1e1e1e]">{row.productName}</td>
                <td className="max-w-[120px] truncate px-4 py-3 text-[13px] text-[#686868]">{row.sku}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.category}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.unitType}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.seasonTag}</td>
                <td className="px-4 py-3 text-[13px] text-[#686868]">{row.dateCreated}</td>
                <td className="px-4 py-3 text-[13px]">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${row.status === 'active'
                      ? 'border-[#efeff3] bg-[#fafafa] text-[#059669]'
                      : 'border-[#efeff3] bg-[#fafafa] text-[#6b7280]'
                      }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${row.status === 'active' ? 'bg-[#059669]' : 'bg-[#9ca3af]'
                        }`}
                    />
                    {row.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Menu as="div" className="relative inline-block text-left">
                    <Menu.Button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#e4e4e6] text-[#686868] hover:bg-[#f6f6f6]"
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
                      <Menu.Items className="absolute right-0 z-20 mt-1 w-[160px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">
                        <Menu.Item>
                          {({ focus }) => (
                            <button
                              type="button"
                              className={`block w-full px-3 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                                }`}
                            >
                              View details
                            </button>
                          )}
                        </Menu.Item>
                      </Menu.Items>
                    </Transition>
                  </Menu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRows.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#efeff3] px-4 py-4">
          <button
            type="button"
            onClick={() => handlePageChange(pageNumber - 1)}
            disabled={pageNumber === 1}
            className="rounded-[10px] border border-[#e4e4e6] px-3 py-2 text-[13px] text-[#686868] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Prev
          </button>
          <div className="flex flex-wrap items-center gap-1">
            {pageNumbers.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePageChange(p)}
                className={`min-w-[36px] rounded-[10px] px-2 py-2 text-[13px] ${p === pageNumber
                  ? 'border border-[#e4e4e6] bg-[#fafafa] font-medium text-[#1e1e1e]'
                  : 'text-[#686868] hover:bg-[#fafafa]'
                  }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handlePageChange(pageNumber + 1)}
            disabled={pageNumber === totalPages}
            className="rounded-[10px] bg-[#059669] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default WarehouseProductsTab;
