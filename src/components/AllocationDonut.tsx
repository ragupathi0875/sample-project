import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { AssetClass } from '../types'
import { formatPercent } from '../lib/format'

export const ASSET_CLASS_COLORS: Record<AssetClass, string> = {
  equity: 'var(--color-equity, #2563eb)',
  bond: 'var(--color-bond, #f59e0b)',
  etf: 'var(--color-etf, #0d9488)',
  crypto: 'var(--color-crypto, #8b5cf6)',
  cash: 'var(--color-cash, #64748b)',
}

interface AllocationSlice {
  assetClass: AssetClass
  pct: number
}

interface AllocationDonutProps {
  data: AllocationSlice[]
}

export function AllocationDonut({ data }: AllocationDonutProps) {
  if (data.length === 0) {
    return <p className="chart-empty">No positions to allocate.</p>
  }
  return (
    <div className="chart-container" data-testid="allocation-donut">
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            dataKey="pct"
            nameKey="assetClass"
            innerRadius={60}
            outerRadius={95}
            stroke="none"
          >
            {data.map((slice) => (
              <Cell key={slice.assetClass} fill={ASSET_CLASS_COLORS[slice.assetClass]} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => formatPercent(value)} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="donut-legend">
        {data.map((slice) => (
          <li key={slice.assetClass}>
            <span
              className="legend-swatch"
              style={{ backgroundColor: ASSET_CLASS_COLORS[slice.assetClass] }}
              aria-hidden="true"
            />
            <span className="legend-label">{slice.assetClass}</span>
            <span className="legend-pct">{formatPercent(slice.pct).replace('+', '')}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
