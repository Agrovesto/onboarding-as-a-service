import { Ban, Loader2, SquarePen } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Product_Detail_Icon } from '@/components/iconSvgs';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import CreateProductModal from '@/features/Organization/WarehouseManagement/createProductModal/CreateProductModal';
import { useAppSelector } from '@/hooks';
import { deactivateProduct, getProductDetails } from '@/services/organization';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  formatProductCreatedDate,
  formatProductQuantityWithUnit,
  type ProductCatalogDetail,
} from '@/utils/warehouseProducts';

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#e4e4e6] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#fafafa]';

const deactivateBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E5E5E5] bg-white px-4 py-2 text-[13px] font-medium text-[#FF383C] hover:bg-[#fef2f2]';

const WarehouseProductDetailPage = () => {
  const { productId: productIdParam } = useParams<{ productId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const productId = Number(productIdParam);

  const [detail, setDetail] = useState<ProductCatalogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const navigate = useNavigate();
  const loadDetail = useCallback(async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(productId) || productId <= 0) {
      setDetail(null);
      setLoading(false);
      setError('Invalid product.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getProductDetails({ businessCode, id: productId });
      if (!res.succeeded || res.data == null) {
        setDetail(null);
        setError(res.message.trim() !== '' ? res.message : 'Unable to load product.');
        return;
      }
      setDetail(res.data);
    } catch (e) {
      console.error('getProductDetails failed', e);
      setDetail(null);
      setError('Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [businessCode, productId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const breadcrumbTitle = useMemo((): string => {
    if (detail != null && detail.productName.trim() !== '') {
      return detail.productName;
    }
    return 'Product';
  }, [detail]);

  const handleDeactivate = async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(productId)) {
      return;
    }
    setIsDeactivating(true);
    try {
      const res = await deactivateProduct({ businessCode, id: productId });
      if (!res.succeeded) {
        toast.error(res.message.trim() !== '' ? res.message : 'Deactivation failed.');
        return;
      }
      toast.success(res.message.trim() !== '' ? res.message : 'Product deactivated.');
      void navigate('/organization/warehouse?tab=products');
      setIsDeactivateOpen(false);
      await loadDetail();
    } catch (e) {
      console.error('deactivateProduct failed', e);
      toast.error('Could not deactivate product.');
    } finally {
      setIsDeactivating(false);
    }
  };

  if (!Number.isFinite(productId) || productId <= 0) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid product.</p>
        <Link to="/organization/warehouse?tab=products" className="mt-2 inline-block text-[#059669]">
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-20 w-full lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
          <Link to="/organization/warehouse?tab=products" className="text-[#686868] hover:text-[#059669]">
            Warehouse
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <Link to="/organization/warehouse?tab=products" className="text-[#686868] hover:text-[#059669]">
            Products
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">{breadcrumbTitle}</span>
        </div>
      </div>

      <div className="p-4">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading product…
          </div>
        )}

        {!loading && error && (
          <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
            {error}
          </div>
        )}

        {!loading && !error && detail && (
          <div className="flex flex-col gap-4">
            <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
              <div className="flex flex-wrap items-start justify-between gap-4 px-[24px] py-[20px]">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-center lg:justify-center">
                    <Product_Detail_Icon />
                  </div>
                  <div>
                    <h3>Product Name</h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-[22px] font-semibold text-[#1e1e1e]">{detail.productName}</h1>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${detail.isActive
                          ? 'bg-[#E8F6ED] text-[#059669]'
                          : 'bg-[#E9E9E9] text-[#6A6A6A]'
                          }`}
                      >
                        <span className="text-[8px]">●</span>
                        {detail.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                  </div>

                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.isActive ? (
                    <button
                      type="button"
                      className={deactivateBtn}
                      onClick={() => setIsDeactivateOpen(true)}
                    >
                      <span className="text-[16px] leading-none"><Ban className="h-4 w-4" /></span>
                      Deactivate
                    </button>
                  ) : null}
                  <button type="button" className={outlineBtn} onClick={() => setIsEditOpen(true)}>
                    <SquarePen className="h-4 w-4" />
                    Edit
                  </button>
                </div>

              </div>
              <div className="px-[24px] py-[20px] w-full lg:w-[410px] ">
                <div className="grid gap-4 grid-cols-3">
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Category</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.productCategory.trim() !== '' ? detail.productCategory : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">SKU</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.productCode.trim() !== '' ? detail.productCode : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Created Date</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {formatProductCreatedDate(detail.createdOn)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
              <div className="rounded-t-[16px] bg-[#F8F8F8] px-[24px] py-[14px]">
                <h3 className="text-[14px] font-medium text-[#989898]">Product Information</h3>
              </div>
              <div className="grid gap-4 px-[24px] py-[20px] sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-[12px] text-[#9ca3af]">Unit Type</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">
                    {detail.unitType.trim() !== '' ? detail.unitType : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#9ca3af]">Default Unit Price</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">—</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#9ca3af]">Season Tag</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">
                    {detail.season.trim() !== '' ? detail.season : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#9ca3af]">Minimum Quantity</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">
                    {formatProductQuantityWithUnit(detail.minimumOrderQuantity, detail.unitType)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#9ca3af]">Maximum Quantity</p>
                  <p className="text-[14px] font-medium text-[#1e1e1e]">
                    {formatProductQuantityWithUnit(detail.maximumOrderQuantity, detail.unitType)}
                  </p>
                </div>
                {detail.description.trim() !== '' ? (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <p className="text-[12px] text-[#9ca3af]">Description</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">{detail.description}</p>
                  </div>
                ) : null}
              </div>
            </section>
          </div>
        )}
      </div>

      {businessCode ? (
        <>
          <CreateProductModal
            isOpen={isEditOpen}
            onClose={() => setIsEditOpen(false)}
            businessCode={businessCode}
            mode="edit"
            productId={productId}
            onSuccess={() => {
              void loadDetail();
            }}
          />
          <ConfirmDeleteModal
            isOpen={isDeactivateOpen}
            title="Deactivate product"
            description={`Are you sure you want to deactivate "${detail?.productName ?? 'this product'}"? It will no longer be available for new financing packages.`}
            onCancel={() => {
              if (isDeactivating) return;
              setIsDeactivateOpen(false);
            }}
            onConfirm={() => void handleDeactivate()}
            isSubmitting={isDeactivating}
            confirmText="Deactivate"
          />
        </>
      ) : null}
    </div>
  );
};

export default WarehouseProductDetailPage;
