import { AppShell } from './components/AppShell'
import { useHashRoute } from './lib/useHashRoute'
import { store } from './store/store'
import { usePortfolioState } from './store/usePortfolioState'
import { Dashboard } from './views/Dashboard'
import { Holdings } from './views/Holdings'
import { Transactions } from './views/Transactions'

export default function App() {
  const [route, navigate] = useHashRoute()
  const state = usePortfolioState()

  return (
    <AppShell route={route} onNavigate={navigate} onReset={store.reset}>
      {route === 'dashboard' && <Dashboard state={state} onNavigate={navigate} />}
      {route === 'holdings' && <Holdings state={state} onNavigate={navigate} />}
      {route === 'transactions' && <Transactions />}
    </AppShell>
  )
}
