import type { ReactNode } from 'react'
import type { Route } from '../lib/useHashRoute'

const NAV_ITEMS: { route: Route; label: string }[] = [
  { route: 'dashboard', label: 'Dashboard' },
  { route: 'holdings', label: 'Holdings' },
  { route: 'transactions', label: 'Transactions' },
]

interface AppShellProps {
  route: Route
  onNavigate: (route: Route) => void
  onReset: () => void
  children: ReactNode
}

function navList(
  className: string,
  label: string,
  route: Route,
  onNavigate: (route: Route) => void,
): ReactNode {
  return (
    <nav className={className} aria-label={label}>
      <ul className="nav-list">
        {NAV_ITEMS.map((item) => (
          <li key={item.route}>
            <button
              type="button"
              className={`nav-link${route === item.route ? ' nav-link-active' : ''}`}
              aria-current={route === item.route ? 'page' : undefined}
              onClick={() => onNavigate(item.route)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function AppShell({ route, onNavigate, onReset, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-title">Wealth Manager</span>
      </header>
      {navList('sidebar-nav', 'Primary', route, onNavigate)}
      <main className="app-content">{children}</main>
      {navList('bottom-nav', 'Primary (mobile)', route, onNavigate)}
      <footer className="app-footer">
        <button type="button" className="btn-link" onClick={onReset}>
          Reset demo data
        </button>
      </footer>
    </div>
  )
}
