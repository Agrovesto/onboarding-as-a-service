import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import StatusBadge from '@/components/common/StatusBadge';
import AppTable, { type AppTableColumn } from '@/components/ui/AppTable';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import CreateProductModal from '@/features/Organization/WarehouseManagement/createProductModal/CreateProductModal';
import TableRowActionMenu from '@/features/shared/InputFinancing/components/TableRowActionMenu';
import { formatInputFinancingDate } from '@/features/shared/InputFinancing/utils/inputFinancingHelpers';
import { useAppSelector } from '@/hooks';
import { deactivateProduct, getProducts } from '@/services/organization';
import type { GetProductsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type ProductRow = GetProductsResponse['data'][number];

/**
 * Product List tab backed by the organization products API.
 */
const ProductListTab: React.FC = () => {
  const navigate = useNavigate();
  const businessCode = useAppSelector(selectBusinessCode);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [editProductId, setEditProductId] = useState<number | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<ProductRow | null>(null);
  const [isDeactivating, setIsDeactivating] = useState<boolean>(false);
  const pageSize = 10;

  const fetchProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getProducts({
        businessCode,
        pageNumber,
        pageSize,
      });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load products.');
        setProducts([]);
        setTotalPages(1);
        return;
      }
      const rows = Array.isArray(response.data) ? response.data : [];
      setProducts(rows);
      setTotalPages(
        typeof response.totalPages === 'number' && response.totalPages > 0
          ? response.totalPages
          : Math.max(1, Math.ceil((response.count > 0 ? response.count : rows.length) / pageSize)),
      );
    } catch (fetchError) {
      console.error('Failed to fetch organization products', fetchError);
      setError('Unable to load products.');
      setProducts([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [businessCode, pageNumber, pageSize]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
  };

  const handleDeactivate = async (): Promise<void> => {
    if (!businessCode || deactivateTarget == null) return;

    setIsDeactivating(true);
    try {
      const response = await deactivateProduct({ businessCode, id: deactivateTarget.id });
      if (!response.succeeded) {
        toast.error(response.message.trim() !== '' ? response.message : 'Deactivation failed.');
        return;
      }
      toast.success(response.message.trim() !== '' ? response.message : 'Product deactivated.');
      setDeactivateTarget(null);
      void fetchProducts();
    } catch (deactivateError) {
      console.error('deactivateProduct failed', deactivateError);
      toast.error('Could not deactivate product.');
    } finally {
      setIsDeactivating(false);
    }
  };

  const columns = useMemo((): AppTableColumn<ProductRow>[] => [
    {
      key: 'productName',
      header: 'Product Name',
      cellClassName: 'max-w-[160px] truncate text-[#1e1e1e]',
      accessor: (row) => row.productName,
    },
    {
      key: 'sku',
      header: 'SKU',
      accessor: (row) => row.productCode,
    },
    {
      key: 'category',
      header: 'Category',
      accessor: (row) => row.productCategory,
    },
    {
      key: 'unitType',
      header: 'Unit Type',
      accessor: (row) => row.unitType,
    },
    {
      key: 'seasonTag',
      header: 'Season Tag',
      accessor: (row) => row.season,
    },
    {
      key: 'dateCreated',
      header: 'Date Created',
      accessor: (row) => formatInputFinancingDate(row.createdOn),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          label={row.isActive ? 'Active' : 'Inactive'}
          tone={row.isActive ? 'active' : 'inactive'}
        />
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <TableRowActionMenu
          tabType="product-list"
          onView={() => {
            void navigate(`/organization/warehouse/product/${row.id}`);
          }}
          onEdit={() => setEditProductId(row.id)}
          onDelete={() => setDeactivateTarget(row)}
        />
      ),
    },
  ], [navigate]);

  return (
    <div className="bg-white">
      <div className="overflow-x-auto p-4">
        <AppTable<ProductRow>
          columns={columns}
          data={error ? [] : products}
          rowKey={(row) => row.id}
          isLoading={loading}
          loadingMessage="Loading products..."
          emptyMessage={
            error ? (
              <span className="text-[#D14343]">{error}</span>
            ) : (
              'No products found.'
            )
          }
          showSerialNumber
          serialNumberOffset={(pageNumber - 1) * pageSize}
          pagination={{
            pageNumber,
            totalPages,
            onPageChange: handlePageChange,
            disabled: loading,
          }}
        />
      </div>

      {businessCode && editProductId != null && (
        <CreateProductModal
          isOpen
          onClose={() => setEditProductId(null)}
          businessCode={businessCode}
          mode="edit"
          productId={editProductId}
          onSuccess={() => {
            setEditProductId(null);
            void fetchProducts();
          }}
        />
      )}

      <ConfirmDeleteModal
        isOpen={deactivateTarget != null}
        title="Deactivate product"
        description={`Are you sure you want to deactivate "${deactivateTarget?.productName ?? 'this product'}"? It will no longer be available for new financing packages.`}
        confirmText="Deactivate"
        submittingText="Deactivating..."
        isSubmitting={isDeactivating}
        onCancel={() => {
          if (isDeactivating) return;
          setDeactivateTarget(null);
        }}
        onConfirm={() => void handleDeactivate()}
      />
    </div>
  );
};

export default ProductListTab;
