import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import TableRowActionMenu from '../components/TableRowActionMenu';
import { formatInputFinancingDate } from '../utils/inputFinancingHelpers';

import StatusBadge from '@/components/common/StatusBadge';
import TablePagination from '@/components/common/TablePagination';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import CreateProductModal from '@/features/Organization/WarehouseManagement/createProductModal/CreateProductModal';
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
          : Math.max(1, Math.ceil((response.count ?? rows.length) / pageSize)),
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

  return (
    <div className="bg-white">
      <div className="p-4">
        <div className="overflow-x-auto rounded-[12px] border border-[#efeff3]">
          <table className="min-w-full">
            <thead className="bg-[#fafafa]">
              <tr>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">S/n</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Product Name
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">SKU</th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Unit Type
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Season Tag
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Date Created
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-[12px] font-medium text-[#686868]">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeff3]">
              {loading && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>
                    Loading products...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#D14343]" colSpan={9}>
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && products.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>
                    No products found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                products.map((row, index) => (
                  <tr key={row.id} className="hover:bg-[#fafafa]">
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {(pageNumber - 1) * pageSize + index + 1}
                    </td>
                    <td className="max-w-[160px] truncate px-4 py-3 text-[13px] text-[#1e1e1e]">
                      {row.productName}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.productCode}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.productCategory}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.unitType}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">{row.season}</td>
                    <td className="px-4 py-3 text-[13px] text-[#686868]">
                      {formatInputFinancingDate(row.createdOn)}
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <StatusBadge
                        label={row.isActive ? 'Active' : 'Inactive'}
                        tone={row.isActive ? 'active' : 'inactive'}
                      />
                    </td>
                    <td className="px-4 py-3 text-[13px]">
                      <TableRowActionMenu
                        tabType="product-list"
                        onView={() => {
                          void navigate(`/organization/warehouse/product/${row.id}`);
                        }}
                        onEdit={() => setEditProductId(row.id)}
                        onDelete={() => setDeactivateTarget(row)}
                      />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <TablePagination
          pageNumber={pageNumber}
          totalPages={totalPages}
          onPageChange={handlePageChange}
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
