import type { ReactElement } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

import type { OverviewChartSlice } from '@/utils/warehouseLocationOverview';

export interface AgentOverviewLegendRow {
  color: string;
  label: string;
  value: string;
}

export interface AgentOverviewDonutChartProps {
  slices: OverviewChartSlice[];
  total: number;
  isLoading: boolean;
  legendRows: AgentOverviewLegendRow[];
}

const CHART_SIZE = 180;
const PIE_INNER_RADIUS = 52;
const PIE_OUTER_RADIUS = 78;

function AgentLegendPill({ color, label, value }: AgentOverviewLegendRow): ReactElement {
  return (
    <div className="flex w-[209px] items-center justify-between rounded-[40px] border border-[#efeff3] bg-[#f1f1f3] px-3 py-1.5">
      <span className="inline-flex items-center gap-2 text-[13px] text-[#686868]">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        {label}:
      </span>
      <span className="text-[13px] font-medium text-[#686868]">{value}</span>
    </div>
  );
}

/**
 * Donut chart for warehouse agent totals with legend pills beside the chart.
 */
const AgentOverviewDonutChart = ({
  slices,
  total,
  isLoading,
  legendRows,
}: AgentOverviewDonutChartProps): ReactElement => {
  const isPlaceholder = slices.length === 1 && slices[0]?.name === 'No data';
  const showLegend = !isPlaceholder && legendRows.length > 0;

  const legendGapClass =
    legendRows.length <= 1 ? 'gap-0' : legendRows.length === 2 ? 'gap-8' : 'gap-3';

  return (
    <div className="relative mx-auto flex w-full justify-center py-1">
      <div className="inline-flex items-center gap-3">
        <div className="relative h-[180px] w-[180px] shrink-0">
          <ResponsiveContainer width="100%" height={CHART_SIZE}>
            <PieChart>
              <Pie
                data={slices}
                cx="50%"
                cy="50%"
                innerRadius={PIE_INNER_RADIUS}
                outerRadius={PIE_OUTER_RADIUS}
                paddingAngle={slices.length > 1 ? 2 : 0}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                stroke="#fff"
                strokeWidth={slices.length > 1 ? 2 : 0}
                isAnimationActive={false}
              >
                {slices.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] text-[#8d8d8d]">Total</span>
            <span className="text-[22px] font-semibold leading-none text-[#1e1e1e]">
              {isLoading ? '…' : new Intl.NumberFormat('en-NG').format(total)}
            </span>
          </div>
        </div>

        {showLegend ? (
          <div className={`flex min-h-[180px] flex-col justify-center ${legendGapClass}`}>
            {legendRows.map((row) => (
              <AgentLegendPill
                key={row.label}
                color={row.color}
                label={row.label}
                value={row.value}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AgentOverviewDonutChart;
