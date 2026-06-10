import { useCallback, useEffect, useMemo, useState } from 'react';

import TableRowActionMenu from '../components/TableRowActionMenu';
import { formatInputFinancingDate } from '../utils/inputFinancingHelpers';

import StatusBadge from '@/components/common/StatusBadge';
import TablePagination from '@/components/common/TablePagination';
import { useAppSelector } from '@/hooks';
import { getProducts } from '@/services/organization';
import type { GetProductsResponse } from '@/services/organization/type';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type ProductRow = GetProductsResponse['data'][number];

/**
 * Product List tab backed by the organization products API.
 */
const ProductListTab: React.FC = () => {
  const businessCode = useAppSelector(selectBusinessCode);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const pageSize = 10;

  const fetchProducts = useCallback(async (): Promise<void> => {
    if (!businessCode) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getProducts({ businessCode });
      if (!response.succeeded) {
        setError(response.message || 'Unable to load products.');
        setProducts([]);
        return;
      }
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (fetchError) {
      console.error('Failed to fetch organization products', fetchError);
      setError('Unable to load products.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(products.length / pageSize)),
    [products.length],
  );

  const paginatedProducts = useMemo(
    () => products.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    [products, pageNumber],
  );

  const handlePageChange = (nextPage: number): void => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPageNumber(nextPage);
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
              {!loading && !error && paginatedProducts.length === 0 && (
                <tr>
                  <td className="p-6 text-center text-[13px] text-[#686868]" colSpan={9}>
                    No products found.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                paginatedProducts.map((row, index) => (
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
                      <TableRowActionMenu />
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
    </div>
  );
};

export default ProductListTab;
