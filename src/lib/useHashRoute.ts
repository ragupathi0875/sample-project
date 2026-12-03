import { useSyncExternalStore } from 'react'

export type Route = 'dashboard' | 'holdings' | 'transactions'

const ROUTES: Route[] = ['dashboard', 'holdings', 'transactions']

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : 'dashboard'
}

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashRoute(): [Route, (route: Route) => void] {
  const route = useSyncExternalStore(subscribeToHash, parseHash)
  const navigate = (next: Route): void => {
    window.location.hash = `/${next}`
  }
  return [route, navigate]
}
