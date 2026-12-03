import { AllocationDonut } from '../components/AllocationDonut'
import { EmptyState } from '../components/EmptyState'
import { PerformanceChart } from '../components/PerformanceChart'
import { SummaryCard } from '../components/SummaryCard'
import { formatCurrency, formatPercent } from '../lib/format'
import { allocation, performanceSeries, portfolioValue } from '../lib/portfolio'
import type { Route } from '../lib/useHashRoute'
import type { AppState } from '../types'

interface DashboardProps {
  state: AppState
  onNavigate: (route: Route) => void
}

export function Dashboard({ state, onNavigate }: DashboardProps) {
  const total = portfolioValue(state.holdings)
  if (total === 0) {
    return (
      <EmptyState
        title="No positions yet"
        message="Your portfolio is empty. Record a buy to get started."
        actionLabel="Record a transaction"
        onAction={() => onNavigate('transactions')}
      />
    )
  }

  const series = performanceSeries(state.holdings)
  const previous = series.length >= 2 ? series[series.length - 2].value : undefined
  const change = previous !== undefined ? total - previous : undefined
  const changePct =
    change !== undefined && previous !== undefined && previous > 0 ? (change / previous) * 100 : undefined
  const changeIsPositive = change !== undefined && change >= 0

  return (
    <section aria-label="Portfolio dashboard">
      <div className="summary-grid">
        <SummaryCard label="Total value" value={formatCurrency(total)} />
        <SummaryCard
          label="Change (last month)"
          value={change !== undefined ? formatCurrency(change) : '—'}
          delta={
            changePct !== undefined ? (
              <span className={changeIsPositive ? 'positive' : 'negative'}>
                {formatPercent(changePct)}
              </span>
            ) : undefined
          }
        />
        <SummaryCard label="Holdings" value={state.holdings.length} />
      </div>
      <div className="dashboard-grid">
        <section className="panel" aria-label="Performance">
          <h2>Performance</h2>
          <PerformanceChart series={series} />
        </section>
        <section className="panel" aria-label="Allocation">
          <h2>Allocation</h2>
          <AllocationDonut data={allocation(state.holdings)} />
        </section>
      </div>
    </section>
  )
}
