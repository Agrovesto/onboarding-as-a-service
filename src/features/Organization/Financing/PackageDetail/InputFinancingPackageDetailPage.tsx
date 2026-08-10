import { Ban, Loader2, SquarePen } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';

import CreatePackageDrawer from '../CreatePackage/CreatePackageDrawer';

import DeactivatePackageModal from './components/DeactivatePackageModal';
import AdditionalCostsTab from './tabs/AdditionalCostsTab';
import FinancialStructureTab from './tabs/FinancialStructureTab';
import PackageInputsTab from './tabs/PackageInputsTab';
import RepaymentBreakdownTab from './tabs/RepaymentBreakdownTab';

import StatusBadge from '@/components/common/StatusBadge';
import { Product_Detail_Icon } from '@/components/iconSvgs';
import InputFinancingTabBar from '@/features/shared/InputFinancing/components/InputFinancingTabBar';
import { useAppSelector } from '@/hooks';
import {
  deactivateInputPackage,
  getInputPackageById,
} from '@/services/organization/input-financing/inputfinancing.service';
import type { GetPackagesDetailsResponse } from '@/services/organization/input-financing/inputfinancing.service.types';
import { selectBusinessCode } from '@/states/slices/businessReducer';

type PackageDetail = GetPackagesDetailsResponse['data'];
type PackageDetailTab = 'financial-structure' | 'repayment-breakdown' | 'package-inputs' | 'additional-costs';

const DETAIL_TABS: { id: PackageDetailTab; label: string }[] = [
  { id: 'financial-structure', label: 'Financial Structure' },
  { id: 'repayment-breakdown', label: 'Repayment Breakdown' },
  { id: 'package-inputs', label: 'Package Inputs (Breakdown)' },
  { id: 'additional-costs', label: 'Additional Costs' },
];

const deactivateBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E5E5E5] bg-white px-4 py-2 text-[13px] font-medium text-[#FF383C] hover:bg-[#fef2f2]';

const editBtn =
  'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E5E5E5] bg-white px-4 py-2 text-[13px] font-medium text-[#686868] hover:bg-[#f6f6f6]';

/**
 * Package detail page for Input Financing package configuration.
 */
const InputFinancingPackageDetailPage: React.FC = () => {
  const { packageId: packageIdParam } = useParams<{ packageId: string }>();
  const businessCode = useAppSelector(selectBusinessCode);
  const navigate = useNavigate();
  const packageId = Number(packageIdParam);

  const [detail, setDetail] = useState<PackageDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PackageDetailTab>('financial-structure');
  const [isDeactivateOpen, setIsDeactivateOpen] = useState<boolean>(false);
  const [isDeactivating, setIsDeactivating] = useState<boolean>(false);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);

  const loadDetail = useCallback(async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(packageId) || packageId <= 0) {
      setDetail(null);
      setLoading(false);
      setError('Invalid package.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await getInputPackageById({ businessCode }, packageId);
      if (!response.succeeded) {
        setDetail(null);
        setError(response.message || 'Unable to load package.');
        return;
      }
      setDetail(response.data);
    } catch (fetchError) {
      console.error('Failed to fetch input package detail', fetchError);
      setDetail(null);
      setError('Unable to load package.');
    } finally {
      setLoading(false);
    }
  }, [businessCode, packageId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const breadcrumbTitle = useMemo((): string => {
    if (detail?.name.trim()) {
      return detail.name;
    }
    return 'Package';
  }, [detail]);

  const handleDeactivate = async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(packageId)) return;
    setIsDeactivating(true);
    try {
      const response = await deactivateInputPackage({ businessCode }, packageId);
      if (!response.succeeded) {
        toast.error(response.message || 'Deactivation failed.');
        return;
      }
      toast.success(response.message || 'Package deactivated.');
      setIsDeactivateOpen(false);
      void navigate('/organization/input-financing');
    } catch (deactivateError) {
      console.error('Failed to deactivate package', deactivateError);
      toast.error('Could not deactivate package.');
    } finally {
      setIsDeactivating(false);
    }
  };

  const tabContent = useMemo(() => {
    if (detail == null) return null;
    switch (activeTab) {
      case 'financial-structure':
        return <FinancialStructureTab detail={detail} />;
      case 'repayment-breakdown':
        return <RepaymentBreakdownTab />;
      case 'package-inputs':
        return (
          <PackageInputsTab
            packageId={packageId}
            packageInputs={detail.packageInputs}
            onRefresh={() => void loadDetail()}
          />
        );
      case 'additional-costs':
        return (
          <AdditionalCostsTab
            packageId={packageId}
            additionalCosts={detail.additionalCosts}
            onRefresh={() => void loadDetail()}
          />
        );
      default:
        return null;
    }
  }, [activeTab, detail, packageId, loadDetail]);

  if (!Number.isFinite(packageId) || packageId <= 0) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid package.</p>
        <Link to="/organization/input-financing" className="mt-2 inline-block text-[#059669]">
          Back to Package Configuration
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-20 w-full lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#e4e4e6] px-4 pb-4 text-[14px]">
          <Link to="/organization/input-financing" className="text-[#686868] hover:text-[#059669]">
            Package Configuration
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">{breadcrumbTitle}</span>
        </div>
      </div>

      <div className="p-4">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading package…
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
                    <p className="text-[13px] text-[#9ca3af]">Package Name</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-[22px] font-semibold text-[#1e1e1e]">{detail.name}</h1>
                      <StatusBadge
                        label={detail.isActive ? 'Active' : 'Inactive'}
                        tone={detail.isActive ? 'active' : 'inactive'}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {detail.isActive && (
                    <button
                      type="button"
                      className={deactivateBtn}
                      onClick={() => setIsDeactivateOpen(true)}
                    >
                      <Ban className="h-4 w-4" />
                      Deactivate
                    </button>
                  )}
                  <button
                    type="button"
                    className={editBtn}
                    onClick={() => setIsEditOpen(true)}
                  >
                    <SquarePen className="h-4 w-4" />
                    Edit
                  </button>
                </div>
              </div>

              <div className="border-t border-[#efeff3] px-[24px] py-[20px]">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Financing Category</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.financingCategory || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Target Crop</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.inputTarget || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Production Season</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.inputSeason || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9ca3af]">Subscription Type</p>
                    <p className="text-[14px] font-medium text-[#1e1e1e]">
                      {detail.subscriptionType || '—'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-[16px] border border-[#efeff3] bg-white">
              <div className="px-4 pt-4">
                <InputFinancingTabBar
                  items={DETAIL_TABS}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  variant="secondary"
                />
              </div>
              {tabContent}
            </section>
          </div>
        )}
      </div>

      <CreatePackageDrawer
        isOpen={isEditOpen}
        mode="edit"
        packageId={packageId}
        onClose={() => setIsEditOpen(false)}
        onSuccess={() => {
          void loadDetail();
        }}
      />

      <DeactivatePackageModal
        isOpen={isDeactivateOpen}
        packageName={detail?.name ?? 'this'}
        isSubmitting={isDeactivating}
        onCancel={() => setIsDeactivateOpen(false)}
        onConfirm={() => void handleDeactivate()}
      />
    </div>
  );
};

export default InputFinancingPackageDetailPage;
