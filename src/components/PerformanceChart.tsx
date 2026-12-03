import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCurrency, formatMonth } from '../lib/format'

interface PerformanceChartProps {
  series: { date: string; value: number }[]
}

export function PerformanceChart({ series }: PerformanceChartProps) {
  if (series.length === 0) {
    return <p className="chart-empty">No price history available.</p>
  }
  return (
    <div className="chart-container" data-testid="performance-chart">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={series} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis
            dataKey="date"
            tickFormatter={formatMonth}
            tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(value: number) => formatCurrency(value)}
            tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
            width={90}
          />
          <Tooltip formatter={(value: number) => formatCurrency(value)} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--color-accent)"
            fill="var(--color-accent)"
            fillOpacity={0.15}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
