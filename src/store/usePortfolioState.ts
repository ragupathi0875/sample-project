import { useSyncExternalStore } from 'react'
import { store } from './store'
import type { AppState } from '../types'

export function usePortfolioState(): AppState {
  return useSyncExternalStore(store.subscribe, store.getState)
}
