import { EmptyState } from '../components/EmptyState'
import { HoldingsTable } from '../components/HoldingsTable'
import type { Route } from '../lib/useHashRoute'
import type { AppState } from '../types'

interface HoldingsProps {
  state: AppState
  onNavigate: (route: Route) => void
}

export function Holdings({ state, onNavigate }: HoldingsProps) {
  if (state.holdings.length === 0) {
    return (
      <EmptyState
        title="No holdings"
        message="You do not hold any positions. Record a buy to open your first one."
        actionLabel="Record a transaction"
        onAction={() => onNavigate('transactions')}
      />
    )
  }
  return (
    <section aria-label="Holdings">
      <h1>Holdings</h1>
      <HoldingsTable holdings={state.holdings} accounts={state.accounts} />
    </section>
  )
}
