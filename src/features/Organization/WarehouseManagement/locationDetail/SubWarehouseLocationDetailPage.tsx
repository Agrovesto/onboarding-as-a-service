import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';

import AssignAgentToLocationModal, {
  type AssignAgentLocationRole,
  type AssignAgentToLocationModalIntent,
} from './AssignAgentToLocationModal';
import LocationDetailAgentsTab from './tabs/LocationDetailAgentsTab';
import LocationDetailInventoryTab from './tabs/LocationDetailInventoryTab';
import LocationDetailOverviewTab from './tabs/LocationDetailOverviewTab';

import CreateOrganizationLocationDrawer from '@/features/Organization/WarehouseManagement/CreateOrganizationLocationDrawer';
import { useAppSelector } from '@/hooks';
import { getLocationDetails } from '@/services/organization';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  coalesceTrimmedWarehouseDetailString,
  parseSubWarehouseLocationDetailTab,
  resolveParentLocationIdForSubCreate,
  type LocationDetailsData,
  type SubWarehouseLocationDetailTab,
} from '@/utils/warehouseLocationDetail';

export type SubWarehouseDetailEntrypoint = 'parentWarehouse' | 'subWarehousesList';

export interface SubWarehouseDetailNavState {
  locationName?: string;
  parentLocationId?: number;
  parentLocationName?: string;
  /** Identifies where the user navigated from; drives breadcrumb shape. */
  from?: SubWarehouseDetailEntrypoint;
}

const DETAIL_TABS: Array<{ key: SubWarehouseLocationDetailTab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'agents', label: 'Agents' },
];

type DetailDrawerState = { kind: 'closed' } | { kind: 'editSub' };

type AssignAgentModalState =
  | { open: false }
  | {
      open: true;
      intent: AssignAgentToLocationModalIntent;
      defaultLocationRole?: AssignAgentLocationRole;
    };

/**
 * Detail page for a sub-warehouse: Overview, Inventory, and Agents (no Sub-warehouses tab).
 * Uses the same location APIs with the sub-warehouse id as `locationId`.
 */
const SubWarehouseLocationDetailPage = () => {
  const { locationId: locationIdParam } = useParams<{ locationId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const routerLocation = useLocation();
  const businessCode = useAppSelector(selectBusinessCode);
  const currentUser = useAppSelector(selectUser);

  const locationId = Number(locationIdParam);
  const navState = (routerLocation.state ?? {}) as SubWarehouseDetailNavState;

  const detailTab = useMemo(
    () => parseSubWarehouseLocationDetailTab(searchParams.get('detailTab')),
    [searchParams],
  );

  const setDetailTab = useCallback(
    (tab: SubWarehouseLocationDetailTab): void => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('detailTab', tab);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const [details, setDetails] = useState<LocationDetailsData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<DetailDrawerState>({ kind: 'closed' });
  const [assignAgentModal, setAssignAgentModal] = useState<AssignAgentModalState>({ open: false });
  const [agentsRefreshKey, setAgentsRefreshKey] = useState(0);

  const loadDetails = useCallback(async (): Promise<void> => {
    if (!businessCode || !Number.isFinite(locationId) || locationId <= 0) {
      setDetails(null);
      setDetailsLoading(false);
      setDetailsError('Invalid sub-warehouse location.');
      return;
    }
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const res = await getLocationDetails({ businessCode, id: locationId });
      if (!res.succeeded) {
        setDetails(null);
        setDetailsError(res.message || 'Unable to load sub-warehouse.');
        return;
      }
      setDetails(res.data);
    } catch (e) {
      console.error('getLocationDetails failed', e);
      setDetails(null);
      setDetailsError('Unable to load sub-warehouse.');
    } finally {
      setDetailsLoading(false);
    }
  }, [businessCode, locationId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const parentLocationId = useMemo((): number | null => {
    const fromNav = navState.parentLocationId;
    if (fromNav != null && Number.isFinite(fromNav) && fromNav > 0) {
      return fromNav;
    }
    if (details != null) {
      return resolveParentLocationIdForSubCreate(details, locationId);
    }
    return null;
  }, [details, locationId, navState.parentLocationId]);

  const parentLocationName = useMemo((): string => {
    const fromNav = navState.parentLocationName?.trim();
    if (fromNav) {
      return fromNav;
    }
    return 'Parent warehouse';
  }, [navState.parentLocationName]);

  const breadcrumbTitle = useMemo((): string => {
    if (details != null && coalesceTrimmedWarehouseDetailString(details.locationName) !== '') {
      return coalesceTrimmedWarehouseDetailString(details.locationName);
    }
    const nameFromNav = navState.locationName?.trim();
    if (nameFromNav) {
      return nameFromNav;
    }
    return 'Sub-warehouse';
  }, [details, navState.locationName]);

  const openEditSub = (): void => {
    setDrawer({ kind: 'editSub' });
  };

  const openMap = (): void => {
    if (!details) return;
    const { latitude, longitude } = details;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }
    window.open(
      `https://www.google.com/maps?q=${latitude},${longitude}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const drawerElement =
    businessCode && drawer.kind === 'editSub' ? (
      <CreateOrganizationLocationDrawer
        isOpen
        onClose={() => setDrawer({ kind: 'closed' })}
        onSuccess={() => {
          void loadDetails();
          setDrawer({ kind: 'closed' });
        }}
        businessCode={businessCode}
        variant="warehouse"
        mode="edit"
        locationId={locationId}
        parentLocationId={parentLocationId}
        parentWarehouseName={parentLocationName}
        submitVariant="subWarehouse"
      />
    ) : null;

  if (!Number.isFinite(locationId) || locationId <= 0) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid sub-warehouse location.</p>
        <Link to="/organization/warehouse?tab=warehouses" className="mt-2 inline-block text-[#059669]">
          Back to Warehouse Management
        </Link>
      </div>
    );
  }

  const parentDetailHref =
    parentLocationId != null
      ? `/organization/warehouse/location/${parentLocationId}?detailTab=subwarehouses`
      : null;

  const cameFromSubWarehousesList = navState.from === 'subWarehousesList';

  const middleBreadcrumb = (() => {
    if (cameFromSubWarehousesList) {
      return (
        <>
          <Link
            to="/organization/warehouse/sub-warehouses"
            className="text-[#686868] hover:text-[#059669]"
          >
            All sub-warehouses
          </Link>
          <span className="text-[#686868]">{'>'}</span>
        </>
      );
    }
    if (parentDetailHref != null) {
      return (
        <>
          <Link to={parentDetailHref} className="text-[#686868] hover:text-[#059669]">
            {parentLocationName}
          </Link>
          <span className="text-[#686868]">{'>'}</span>
        </>
      );
    }
    return null;
  })();

  return (
    <div className="w-full mb-10 lg:mb-0">
      <div className="border-b border-[#e4e4e6] pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[14px] border-b border-[#e4e4e6] px-4 pb-4">
          <Link to="/organization/warehouse?tab=warehouses" className="text-[#686868] hover:text-[#059669]">
            Warehouse Management
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          {middleBreadcrumb}
          <span className="font-medium text-[#059669]">{breadcrumbTitle}</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-4">
          <div className="flex flex-wrap items-end gap-6">
            {DETAIL_TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setDetailTab(key)}
                className={`relative pb-4 text-[14px] font-medium ${
                  detailTab === key
                    ? 'text-[#059669]'
                    : 'text-[#686868] hover:text-[#1e1e1e]'
                }`}
              >
                {label}
                {detailTab === key ? (
                  <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 rounded-full bg-[#059669]" />
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4">
        {detailsLoading && (
          <div className="flex items-center justify-center gap-2 py-20 text-[14px] text-[#686868]">
            <Loader2 className="h-6 w-6 animate-spin" />
            Loading sub-warehouse…
          </div>
        )}

        {!detailsLoading && detailsError && (
          <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">
            {detailsError}
          </div>
        )}

        {!detailsLoading && !detailsError && details && (
          <>
            {detailTab === 'overview' && (
              <LocationDetailOverviewTab
                locationId={locationId}
                data={details}
                breadcrumbLocationName={breadcrumbTitle}
                showAddSubWarehouse={false}
                locationIdLabel="Sub-warehouse ID"
                onEditDetails={openEditSub}
                onAddSubWarehouse={() => undefined}
                onAssignAgent={() => {
                  setAssignAgentModal({ open: true, intent: 'assignToLocation' });
                }}
                onEditCapacity={openEditSub}
                onEditModules={openEditSub}
                onViewMap={openMap}
                onEditLocation={openEditSub}
              />
            )}
            {detailTab === 'inventory' && (
              <LocationDetailInventoryTab businessCode={businessCode ?? ''} locationId={locationId} />
            )}
            {detailTab === 'agents' && businessCode && (
              <LocationDetailAgentsTab
                businessCode={businessCode}
                locationId={locationId}
                agentsRefreshKey={agentsRefreshKey}
                changePrimaryAgentButtonLabel="Change Agent"
                onChangePrimaryAgent={() => {
                  setAssignAgentModal({ open: true, intent: 'changePrimaryAtLocation' });
                }}
                onAssignPrimaryAgent={() => {
                  setAssignAgentModal({
                    open: true,
                    intent: 'assignToLocation',
                    defaultLocationRole: 'primary',
                  });
                }}
                onAddSupportingAgent={() => {
                  setAssignAgentModal({
                    open: true,
                    intent: 'assignToLocation',
                    defaultLocationRole: 'supporting',
                  });
                }}
                onAgentsChanged={() => setAgentsRefreshKey((k) => k + 1)}
              />
            )}
          </>
        )}
      </div>

      {drawerElement}

      {businessCode ? (
        <AssignAgentToLocationModal
          isOpen={assignAgentModal.open}
          onClose={() => setAssignAgentModal({ open: false })}
          businessCode={businessCode}
          locationId={locationId}
          intent={assignAgentModal.open ? assignAgentModal.intent : 'assignToLocation'}
          defaultLocationRole={
            assignAgentModal.open ? assignAgentModal.defaultLocationRole : undefined
          }
          lockedAgentUserId={details?.primaryAgent?.userId}
          performedByUserId={currentUser?.id ?? ''}
          onSuccess={() => {
            void loadDetails();
            setAgentsRefreshKey((k) => k + 1);
          }}
        />
      ) : null}
    </div>
  );
};

export default SubWarehouseLocationDetailPage;
