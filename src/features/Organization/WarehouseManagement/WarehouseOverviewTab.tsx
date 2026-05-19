import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

import { Inbound_Outbound_Icon, Inventory_By_Category_Icon, Occupancy_Rate_Icon, Sub_Warehouse_Total_Icon, Total_Storage_Capacity_Icon, Warehouse_Total_Icon } from '@/components/iconSvgs';
import AgentOverviewDonutChart from '@/features/Organization/WarehouseManagement/AgentOverviewDonutChart';
import { getAgents, getLocationDashboard } from '@/services/organization';
import type { GetAgentsResponse, GetLocationDashboardResponse } from '@/services/organization/type';
import {
  coalesceTrimmedLocationString,
  computeUsagePercent,
  resolveLocationUsageStock,
  type LocationListRow,
} from '@/utils/organizationWarehouse';
import {
  buildDashboardAgentChartSlices,
  buildInboundOutboundChartSlices,
  formatInboundOutboundLegendValue,
  formatInventoryOverviewSubtitle,
  formatOccupancyOverviewSubtitle,
  formatOccupancyRateDisplay,
  type OverviewChartSlice,
} from '@/utils/warehouseLocationOverview';

export type OverviewTimeRange = 'all' | 'month' | 'quarter';

const OVERVIEW_PERIOD_LABELS: Record<OverviewTimeRange, string> = {
  all: 'All time',
  month: 'This month',
  quarter: 'This quarter',
};

export interface WarehouseOverviewTabProps {
  businessCode: string | null;
  warehouseRows: LocationListRow[];
  warehouseTypeId: number | null;
  locationsLoading: boolean;
  /** Reserved until the dashboard API accepts a period query parameter. */
  overviewPeriod: OverviewTimeRange;
  onNavigateToWarehouses?: () => void;
}

const numberFormatter = new Intl.NumberFormat('en-NG');

type DashboardData = GetLocationDashboardResponse['data'];

const WarehouseOverviewTab = ({
  businessCode,
  warehouseRows,
  warehouseTypeId,
  locationsLoading,
  overviewPeriod,
  onNavigateToWarehouses,
}: WarehouseOverviewTabProps) => {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsRows, setAgentsRows] = useState<GetAgentsResponse['data']>([]);

  const fetchDashboard = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setDashboard(null);
      setDashboardError(null);
      return;
    }
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const response = await getLocationDashboard({ businessCode });
      if (response.succeeded && response.data != null) {
        setDashboard(response.data);
      } else {
        setDashboard(null);
        setDashboardError(response.message || 'Unable to load location overview.');
      }
    } catch (error) {
      console.error('getLocationDashboard failed', error);
      setDashboard(null);
      setDashboardError('Unable to load location overview.');
    } finally {
      setDashboardLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const fetchAgentsFallback = useCallback(async (): Promise<void> => {
    if (!businessCode) {
      setAgentsRows([]);
      return;
    }
    setAgentsLoading(true);
    try {
      const response = await getAgents({ businessCode });
      const rows = Array.isArray(response.data) ? response.data : [];
      setAgentsRows(rows);
    } catch (error) {
      console.error('Failed to load agents for warehouse overview fallback', error);
      setAgentsRows([]);
    } finally {
      setAgentsLoading(false);
    }
  }, [businessCode]);

  useEffect(() => {
    if (!businessCode || dashboardLoading) {
      return;
    }
    if (dashboard !== null) {
      return;
    }
    void fetchAgentsFallback();
  }, [businessCode, dashboard, dashboardLoading, fetchAgentsFallback]);

  const fallbackMetrics = useMemo(() => {
    const totalWarehouseCount = warehouseRows.length;
    const totalSubWarehouseCount = 0;
    const totalCapacityRaw = warehouseRows.reduce(
      (sum, r) => sum + (Number.isFinite(r.capacity) ? r.capacity : 0),
      0,
    );
    const totalCapacityDisplay = Math.round(totalCapacityRaw);

    let occupancySum = 0;
    let occupancyCount = 0;
    warehouseRows.forEach((r) => {
      const pct = computeUsagePercent(r.capacity, resolveLocationUsageStock(r));
      occupancySum += pct;
      occupancyCount += 1;
    });
    const occupancyRateDisplay =
      occupancyCount > 0 ? Math.round(occupancySum / occupancyCount) : 0;

    const categorySet = new Set<string>();
    warehouseRows.forEach((r) => {
      const typeName = coalesceTrimmedLocationString(r.locationTypeName);
      if (typeName) {
        categorySet.add(typeName);
      }
    });
    const inventoryCategoryCount = categorySet.size;

    return {
      totalWarehouseCount,
      totalSubWarehouseCount,
      totalCapacityDisplay,
      occupancyRateDisplay,
      inventoryCategoryCount,
    };
  }, [warehouseRows]);

  const usesDashboard = dashboard !== null;

  const totalWarehousesDisplay = usesDashboard
    ? dashboard.totalWarehouses
    : fallbackMetrics.totalWarehouseCount;
  const totalSubWarehousesDisplay = usesDashboard
    ? dashboard.totalSubWarehouses
    : fallbackMetrics.totalSubWarehouseCount;
  const totalCapacityDisplay = usesDashboard
    ? dashboard.totalCapacity
    : fallbackMetrics.totalCapacityDisplay;

  const occupancyDisplay = usesDashboard
    ? formatOccupancyRateDisplay(dashboard.occupancyRate)
    : `${fallbackMetrics.occupancyRateDisplay}%`;

  const inventoryMainDisplay = usesDashboard
    ? dashboard.totalInventory
    : fallbackMetrics.inventoryCategoryCount;
  const inventorySubtitle = usesDashboard
    ? formatInventoryOverviewSubtitle(dashboard)
    : 'Distinct storage categories';

  const occupancySubtitle = usesDashboard
    ? formatOccupancyOverviewSubtitle(dashboard)
    : 'Estimated from loaded locations';

  const inboundOutboundChartData = useMemo(
    () => (usesDashboard ? buildInboundOutboundChartSlices(dashboard) : []),
    [usesDashboard, dashboard],
  );

  const inboundOutboundTotal = usesDashboard
    ? dashboard.totalIncomingInventory + dashboard.totalOutgoingInventory
    : 0;

  const inboundOutboundLegendRows = usesDashboard
    ? [
      {
        color: '#059669',
        label: 'Incoming',
        value: formatInboundOutboundLegendValue(
          dashboard.totalIncomingInventory,
          inboundOutboundTotal,
        ),
      },
      {
        color: '#989898',
        label: 'Outgoing',
        value: formatInboundOutboundLegendValue(
          dashboard.totalOutgoingInventory,
          inboundOutboundTotal,
        ),
      },
    ]
    : [];

  const agentChartData = useMemo((): OverviewChartSlice[] => {
    if (usesDashboard) {
      return buildDashboardAgentChartSlices(dashboard);
    }
    if (agentsRows.length === 0) {
      return [];
    }
    const assigned = agentsRows.filter((a) => a.locationCount > 0).length;
    const unassigned = agentsRows.length - assigned;
    return [
      { name: 'Assigned', value: assigned, color: '#059669' },
      { name: 'Unassigned', value: unassigned, color: '#9ca3af' },
    ].filter((d) => d.value > 0);
  }, [usesDashboard, dashboard, agentsRows]);

  const agentTotal = usesDashboard
    ? dashboard.activeAgents + dashboard.inactiveAgents
    : agentsRows.length;

  const agentLegendRows = usesDashboard
    ? [
      {
        color: '#059669',
        label: 'Active',
        value: `${numberFormatter.format(dashboard.activeAgents)} agents`,
      },
      {
        color: '#9ca3af',
        label: 'Inactive',
        value: `${numberFormatter.format(dashboard.inactiveAgents)} agents`,
      },
    ]
    : [
      {
        color: '#059669',
        label: 'Assigned to locations',
        value: `${numberFormatter.format(agentsRows.filter((a) => a.locationCount > 0).length)} agents`,
      },
      {
        color: '#9ca3af',
        label: 'Not assigned',
        value: `${numberFormatter.format(agentsRows.filter((a) => a.locationCount === 0).length)} agents`,
      },
    ];

  const agentPieSlices =
    agentChartData.length > 0
      ? agentChartData
      : [{ name: 'No data', value: 1, color: '#e5e7eb' }];

  const inboundOutboundPieSlices =
    inboundOutboundChartData.length > 0
      ? inboundOutboundChartData
      : [{ name: 'No data', value: 1, color: '#e5e7eb' }];

  // if warehouseTypeId is null and locationsLoading is false, show the blockWarehouses message
  const blockWarehouses = warehouseTypeId == null && !locationsLoading;

  const metricsPending = dashboardLoading && dashboard === null;
  const agentsPending = metricsPending || (!usesDashboard && agentsLoading);
  const showInboundOutboundPlaceholder = !usesDashboard && !metricsPending;

  return (
    <div className="space-y-6">
      {dashboardError && (
        <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          {dashboardError} Showing estimates from loaded locations where possible.
        </div>
      )}

      {blockWarehouses && (
        <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          Configure the warehouse location type to see accurate overview metrics.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SummaryMetricCard
          title="Total warehouse"
          value={totalWarehousesDisplay}
          isLoading={metricsPending}
          icon={<Warehouse_Total_Icon />}
          onSeeMore={onNavigateToWarehouses}
        />
        <SummaryMetricCard
          title="Total sub-warehouse"
          value={totalSubWarehousesDisplay}
          isLoading={metricsPending}
          icon={<Sub_Warehouse_Total_Icon />}
          onSeeMore={onNavigateToWarehouses}
        />
        <SummaryMetricCard
          title="Total storage capacity"
          value={totalCapacityDisplay}
          isLoading={metricsPending}
          icon={<Total_Storage_Capacity_Icon />}
          onSeeMore={onNavigateToWarehouses}
        />
      </div>



      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="">
          <div className="flex h-full flex-col justify-between rounded-[14px] border border-[#efeff3] bg-white  shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
            <div className="p-5">
              <div className="flex items-center gap-2">
                <Inbound_Outbound_Icon />
                <h3 className=" text-[14px] font-medium text-[#1e1e1e]">Inbound vs Outbound</h3>

              </div>
              {showInboundOutboundPlaceholder ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                  <p className="max-w-[240px] text-[13px] text-[#686868]">
                    Movement analytics unavailable. Load overview data to display inbound and outbound
                    totals.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 py-4">
                  <div className="relative mx-auto h-[180px] w-[180px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={inboundOutboundPieSlices}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={72}
                          paddingAngle={2}
                          dataKey="value"
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                        >
                          {inboundOutboundPieSlices.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[11px] text-[#8d8d8d]">Total</span>
                      <span className="text-[20px] font-semibold leading-none text-[#1e1e1e]">
                        {metricsPending ? '…' : numberFormatter.format(inboundOutboundTotal)}
                      </span>
                    </div>
                  </div>
                  {usesDashboard ? (
                    <div className="w-full space-y-2 self-start">
                      {inboundOutboundLegendRows.map((row) => (
                        <LegendRow key={row.label} color={row.color} label={row.label} value={row.value} />
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="border-t border-[#e4e4e6] px-4 py-3">
              <button
                type="button"
                onClick={() => void navigate('/organization/warehouses?tab=warehouses')}
                className="flex items-center justify-between w-full gap-1 text-[13px] font-medium text-[#686868] disabled:opacity-40 "
                disabled={false}
              >
                <span className="text-[13px] font-medium text-[#686868]">See more</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 ">
          <div className="rounded-[14px] border border-[#efeff3] bg-white  shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Occupancy_Rate_Icon />
                <h3 className=" text-[14px] font-medium text-[#1e1e1e]">Occupancy rate</h3>

              </div>
              <p className="text-[28px] font-semibold text-[#1e1e1e]">
                {metricsPending ? '…' : occupancyDisplay}
              </p>
              <p className="mt-1 text-[12px] text-[#9ca3af]">{occupancySubtitle}</p>
            </div>

            <div className="mt-4 border-t border-[#e4e4e6] px-4 py-3">
              <button
                type="button"
                onClick={onNavigateToWarehouses}
                className="flex items-center justify-between w-full gap-1 text-[13px] font-medium text-[#686868] disabled:opacity-40 "
              >
                See more
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="rounded-[14px] border border-[#efeff3] bg-white  shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
            <div className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Inventory_By_Category_Icon />
                <h3 className=" text-[14px] font-medium text-[#1e1e1e]">Inventory by category</h3>

              </div>
              <p className="text-[28px] font-semibold text-[#1e1e1e]">
                {metricsPending ? '…' : numberFormatter.format(inventoryMainDisplay)}
              </p>
              <p className="mt-1 text-[12px] text-[#9ca3af]">{inventorySubtitle}</p>
            </div>


            <div className="mt-4 border-t border-[#e4e4e6] px-4 py-3">
              <button
                type="button"
                onClick={onNavigateToWarehouses}
                className="flex items-center justify-between w-full gap-1 text-[13px] font-medium text-[#686868] disabled:opacity-40 "
              >
                See more
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

          </div>
        </div>

        <div className="">
          <div className="flex h-full justify-between flex-col rounded-[14px] border border-[#efeff3] bg-white p-5 shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)]">
            <div className="flex items-center gap-2 mb-3">
              <Inbound_Outbound_Icon />
              <h3 className=" text-[14px] font-medium text-[#1e1e1e]">Total Agents</h3>
            </div>

            <AgentOverviewDonutChart
              slices={agentPieSlices}
              total={agentTotal}
              isLoading={agentsPending}
              legendRows={agentLegendRows}
            />
            <button
              type="button"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-[#059669]"
            >
              See all
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SummaryMetricCardProps {
  title: string;
  value: number;
  isLoading?: boolean;
  icon: ReactNode;
  onSeeMore?: () => void;
}

const SummaryMetricCard = ({ title, value, isLoading, icon, onSeeMore }: SummaryMetricCardProps) => (
  <div className="flex flex-col rounded-[16px] border border-[#efeff3] bg-white shadow-[0px_1px_2px_0px_rgba(229,229,229,0.38)] ">
    <div className="flex items-center gap-2 px-4 py-3">

      {icon}

      <p className="text-[13px] text-[#686868] font-medium">{title}</p>
    </div>

    <p className="text-[28px] font-semibold text-[#1e1e1e] px-4 py-3">
      {isLoading ? '…' : numberFormatter.format(value)}
    </p>

    <div className="mt-4 border-t border-[#e4e4e6] px-4 py-3">
      <button
        type="button"
        onClick={onSeeMore}
        className="flex items-center justify-between w-full gap-1 text-[13px] font-medium text-[#686868] disabled:opacity-40 "
        disabled={!onSeeMore}
      >
        <span className="text-[13px] font-medium text-[#686868]">See more</span>
        <ArrowUpRight className="h-4 w-4" />
      </button>
    </div>
  </div>
);

interface LegendRowProps {
  color: string;
  label: string;
  value: string;
}

const LegendRow = ({ color, label, value }: LegendRowProps) => (
  <div className="flex items-center justify-between w-[209px] rounded-[40px] border border-[#efeff3] bg-[#F1F1F3] px-3 py-2">
    <span className="inline-flex items-center gap-2 text-[13px] text-[#686868]">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      {label}:
    </span>
    <span className="text-[13px] font-medium text-[#686868]">{value}</span>
  </div>
);

export default WarehouseOverviewTab;
