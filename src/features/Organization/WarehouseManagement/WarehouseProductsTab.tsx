import { Menu, Transition } from '@headlessui/react';
import { Eye, MoreHorizontal } from 'lucide-react';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';

import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import { getProducts } from '@/services/organization';
import { getApiErrorMessage } from '@/utils/getApiErrorMessage';
import {
  mapApiProductToTableRow,
  type ProductCatalogTableRow,
} from '@/utils/warehouseProducts';

export type ProductStatusFilter = 'all' | 'active' | 'inactive';

export interface WarehouseProductsTabProps {
  businessCode: string;
  productCategory: string;
  productStatus: ProductStatusFilter;
  productSeason: string;
  productsRefreshKey?: number;
  onViewProduct: (productId: number) => void;
  /** Called when a page of products loads so parent can build season filter options. */
  onAvailableSeasonsDiscovered?: (seasons: string[]) => void;
}

const PAGE_SIZE = 10;

/**
 * Renders the active/inactive status pill for a product catalog row.
 *
 * @param status - Product catalog status value.
 * @returns Status badge element.
 */
const ProductStatusBadge = ({
  status,
}: {
  status: ProductCatalogTableRow['status'];
}): ReactElement => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${status === 'active'
      ? 'border-[#efeff3] bg-[#fafafa] text-[#059669]'
      : 'border-[#efeff3] bg-[#fafafa] text-[#6b7280]'
      }`}
  >
    <span
      className={`h-1.5 w-1.5 rounded-full ${status === 'active' ? 'bg-[#059669]' : 'bg-[#9ca3af]'
        }`}
    />
    {status === 'active' ? 'Active' : 'Inactive'}
  </span>
);

/**
 * Row action menu for viewing product details.
 *
 * @param productId - Product id to open.
 * @param onViewProduct - Callback invoked when View details is clicked.
 * @returns Action menu element.
 */
const ProductRowActions = ({
  productId,
  onViewProduct,
}: {
  productId: number;
  onViewProduct: (productId: number) => void;
}): ReactElement => (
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
      <Menu.Items className="absolute right-0 z-20 mt-1 w-[120px] origin-top-right rounded-[12px] border border-[#e8e8e8] bg-white py-1 shadow-lg focus:outline-none">
        <Menu.Item>
          {({ focus }) => (
            <button
              type="button"
              onClick={() => onViewProduct(productId)}
              className={`flex w-fit items-center gap-2 px-3 py-2 text-left text-[13px] text-[#686868] ${focus ? 'bg-[#f6f6f6]' : ''
                }`}
            >
              <Eye className="h-4 w-4" /> View details
            </button>
          )}
        </Menu.Item>
      </Menu.Items>
    </Transition>
  </Menu>
);

const WarehouseProductsTab = ({
  businessCode,
  productCategory,
  productStatus,
  productSeason,
  productsRefreshKey = 0,
  onViewProduct,
  onAvailableSeasonsDiscovered,
}: WarehouseProductsTabProps) => {
  const [pageNumber, setPageNumber] = useState(1);
  const [rows, setRows] = useState<ProductCatalogTableRow[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async (): Promise<void> => {
    if (!businessCode.trim()) {
      setRows([]);
      setError('Business code is required.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getProducts({
        businessCode,
        pageNumber,
        pageSize: PAGE_SIZE,
      });
      if (!response.succeeded) {
        setRows([]);
        setError(
          response.message.trim() !== '' ? response.message : 'Unable to load products.',
        );
        setTotalPages(1);
        return;
      }
      const chunk = Array.isArray(response.data) ? response.data : [];
      const mapped = chunk.map(mapApiProductToTableRow);
      setRows(mapped);
      if (onAvailableSeasonsDiscovered) {
        const seasons = [
          ...new Set(
            mapped
              .map((r) => r.seasonTag.trim())
              .filter((s) => s !== '' && s !== '—'),
          ),
        ].sort();
        onAvailableSeasonsDiscovered(seasons);
      }
      const apiTotal =
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : 1;
      setTotalPages(apiTotal);
    } catch (e) {
      console.error('getProducts failed', e);
      setRows([]);
      setError(getApiErrorMessage(e, 'Unable to load products.'));
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, pageNumber, onAvailableSeasonsDiscovered]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts, productsRefreshKey]);

  useEffect(() => {
    setPageNumber(1);
  }, [productCategory, productStatus, productSeason]);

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

  const columns = useMemo((): AppTableColumn<ProductCatalogTableRow>[] => {
    return [
      {
        key: 'productName',
        header: 'Product Name',
        cellClassName: 'max-w-[140px] truncate text-[#1e1e1e]',
        render: (row) => row.productName,
      },
      {
        key: 'sku',
        header: 'SKU',
        cellClassName: 'max-w-[120px] truncate',
        render: (row) => row.sku,
      },
      {
        key: 'category',
        header: 'Category',
        render: (row) => row.category,
      },
      {
        key: 'unitType',
        header: 'Unit Type',
        render: (row) => row.unitType,
      },
      {
        key: 'seasonTag',
        header: 'Season Tag',
        render: (row) => row.seasonTag,
      },
      {
        key: 'dateCreated',
        header: 'Date Created',
        render: (row) => row.dateCreated,
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <ProductStatusBadge status={row.status} />,
      },
      {
        key: 'action',
        header: 'Action',
        render: (row) => (
          <ProductRowActions productId={row.id} onViewProduct={onViewProduct} />
        ),
      },
    ];
  }, [onViewProduct]);

  return (

    <div className="overflow-x-auto">
      <AppTable<ProductCatalogTableRow>
        columns={columns}
        data={error ? [] : filteredRows}
        rowKey={(row) => row.id}
        isLoading={loading}
        loadingMessage="Loading products..."
        emptyMessage={
          error ? (
            <span className="text-[#D14343]">{error}</span>
          ) : (
            'No products match your filters.'
          )
        }
        showSerialNumber
        serialNumberOffset={(pageNumber - 1) * PAGE_SIZE}
        pagination={{
          pageNumber,
          totalPages,
          onPageChange: setPageNumber,
          variant: 'numbered',
          showEllipsis: false,
          disabled: loading,
          hideWhenSinglePage: false,
          className: 'border-t border-[#efeff3] px-4 py-4',
        }}
      />
    </div>
  );
};

export default WarehouseProductsTab;
