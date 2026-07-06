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
import LocationDetailSubWarehousesTab from './tabs/LocationDetailSubWarehousesTab';

import CreateOrganizationLocationDrawer from '@/features/Organization/WarehouseManagement/CreateOrganizationLocationDrawer';
import { useAppSelector } from '@/hooks';
import { getLocationDetails } from '@/services/organization';
import { selectUser } from '@/states/slices/authReducer';
import { selectBusinessCode } from '@/states/slices/businessReducer';
import {
  parseWarehouseLocationDetailTab,
  resolveParentLocationIdForSubCreate,
  type LocationDetailsData,
  type WarehouseLocationDetailTab,
} from '@/utils/warehouseLocationDetail';

interface WarehouseDetailNavState {
  locationName?: string;
  state?: string;
  lga?: string;
}

const DETAIL_TABS: Array<{ key: WarehouseLocationDetailTab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'subwarehouses', label: 'Sub-warehouses' },
  { key: 'agents', label: 'Agents' },
];

type DetailDrawerState =
  | { kind: 'closed' }
  | { kind: 'editParent' }
  | { kind: 'createSub' }
  | { kind: 'editSub'; subId: number };

type AssignAgentModalState =
  | { open: false }
  | {
      open: true;
      intent: AssignAgentToLocationModalIntent;
      defaultLocationRole?: AssignAgentLocationRole;
    };

const WarehouseLocationDetailPage = () => {
  const { locationId: locationIdParam } = useParams<{ locationId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const routerLocation = useLocation();
  const businessCode = useAppSelector(selectBusinessCode);
  const currentUser = useAppSelector(selectUser);

  const locationId = Number(locationIdParam);

  const detailTab = useMemo(
    () => parseWarehouseLocationDetailTab(searchParams.get('detailTab')),
    [searchParams],
  );

  const setDetailTab = useCallback(
    (tab: WarehouseLocationDetailTab): void => {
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

  const navState = (routerLocation.state ?? {}) as WarehouseDetailNavState;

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
      setDetailsError('Invalid warehouse location.');
      return;
    }
    setDetailsLoading(true);
    setDetailsError(null);
    try {
      const res = await getLocationDetails({ businessCode, id: locationId });
      if (!res.succeeded) {
        setDetails(null);
        setDetailsError(res.message || 'Unable to load warehouse.');
        return;
      }
      setDetails(res.data);
    } catch (e) {
      console.error('getLocationDetails failed', e);
      setDetails(null);
      setDetailsError('Unable to load warehouse.');
    } finally {
      setDetailsLoading(false);
    }
  }, [businessCode, locationId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const resolvedParentLocationId = useMemo(
    () => resolveParentLocationIdForSubCreate(details, locationId),
    [details, locationId],
  );

  const breadcrumbTitle = useMemo((): string => {
    if (details !== null && details.locationName.trim() !== '') {
      return details.locationName;
    }
    const nameFromNav = navState.locationName?.trim();
    if (nameFromNav) {
      return nameFromNav;
    }
    return 'Warehouse';
  }, [details, navState.locationName]);

  const openMap = (): void => {
    if (!details) return;
    const { latitude, longitude } = details;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }
    window.open(`https://www.google.com/maps?q=${latitude},${longitude}`, '_blank', 'noopener,noreferrer');
  };

  const openEditParent = (): void => {
    setDrawer({ kind: 'editParent' });
  };

  const resolveDrawerLocationId = (): number | undefined => {
    if (drawer.kind === 'editParent') {
      return locationId;
    }
    if (drawer.kind === 'editSub') {
      return drawer.subId;
    }
    return undefined;
  };

  const drawerElement =
    businessCode && drawer.kind !== 'closed' ? (
      <CreateOrganizationLocationDrawer
        isOpen
        onClose={() => setDrawer({ kind: 'closed' })}
        onSuccess={() => {
          void loadDetails();
          setDrawer({ kind: 'closed' });
        }}
        businessCode={businessCode}
        variant="warehouse"
        mode={drawer.kind === 'createSub' ? 'create' : 'edit'}
        locationId={resolveDrawerLocationId()}
        parentLocationId={
          drawer.kind === 'createSub' ? resolvedParentLocationId : null
        }
        parentWarehouseName={breadcrumbTitle}
        submitVariant={
          drawer.kind === 'createSub' || drawer.kind === 'editSub' ? 'subWarehouse' : 'standard'
        }
      />
    ) : null;

  if (!Number.isFinite(locationId) || locationId <= 0) {
    return (
      <div className="p-6">
        <p className="text-[14px] text-[#b91c1c]">Invalid location.</p>
        <Link to="/organization/warehouse?tab=warehouses" className="mt-2 inline-block text-[#059669]">
          Back to Warehouse Management
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full mb-10 lg:mb-0">
      <div className="border-b border-[#e4e4e6]  pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[14px] border-b border-[#e4e4e6] px-4 pb-4">
          <Link to="/organization/warehouse?tab=warehouses" className="text-[#686868] hover:text-[#059669]">
            Warehouse Management
          </Link>
          <span className="text-[#686868]">{'>'}</span>
          <span className="font-medium text-[#059669]">{breadcrumbTitle}</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-4">
          <div className="flex flex-wrap items-end gap-6">
            {DETAIL_TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setDetailTab(key)}
                className={`relative pb-4 text-[14px] font-medium ${detailTab === key ? 'text-[#059669]' : 'text-[#686868] hover:text-[#1e1e1e]'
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
            Loading warehouse…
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
                onEditDetails={openEditParent}
                onAddSubWarehouse={() => setDrawer({ kind: 'createSub' })}
                onAssignAgent={() => {
                  setAssignAgentModal({ open: true, intent: 'assignToLocation' });
                }}
                onEditCapacity={openEditParent}
                onEditModules={openEditParent}
                onViewMap={openMap}
                onEditLocation={openEditParent}
              />
            )}
            {detailTab === 'inventory' && (
              <LocationDetailInventoryTab businessCode={businessCode ?? ''} locationId={locationId} />
            )}
            {detailTab === 'subwarehouses' && (
              <LocationDetailSubWarehousesTab
                businessCode={businessCode ?? ''}
                parentLocationId={resolvedParentLocationId ?? locationId}
                parentLocationName={breadcrumbTitle}
                onAddSubWarehouse={() => setDrawer({ kind: 'createSub' })}
                onEditSubWarehouse={(row) => setDrawer({ kind: 'editSub', subId: row.id })}
                onRefreshParentDetails={() => {
                  void loadDetails();
                }}
              />
            )}
            {detailTab === 'agents' && businessCode && (
              <LocationDetailAgentsTab
                businessCode={businessCode}
                locationId={locationId}
                agentsRefreshKey={agentsRefreshKey}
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

export default WarehouseLocationDetailPage;
