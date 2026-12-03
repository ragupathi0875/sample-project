import { seedState } from '../data/seed'
import { applyTransaction } from '../lib/portfolio'
import type { AppState, Transaction } from '../types'

const STORAGE_KEY = 'wealth-management-app-state-v1'

function isAppState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<AppState>
  return (
    Array.isArray(candidate.accounts) &&
    Array.isArray(candidate.holdings) &&
    Array.isArray(candidate.transactions) &&
    candidate.holdings.every(
      (h) =>
        typeof h === 'object' &&
        h !== null &&
        typeof (h as HoldingLike).quantity === 'number',
    )
  )
}

interface HoldingLike {
  quantity: unknown
}

function persist(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage unavailable (quota, private mode): the app keeps running on the
    // in-memory state and simply does not survive a reload.
  }
}

export function loadState(): AppState {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  if (raw === null) return seedState()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isAppState(parsed)) throw new Error('Stored state has an unexpected shape')
    return parsed
  } catch {
    // Corrupt or malformed storage: fall back to the seed and overwrite the bad entry.
    const fresh = seedState()
    persist(fresh)
    return fresh
  }
}

let state: AppState = loadState()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

export const store = {
  getState(): AppState {
    return state
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  recordTransaction(tx: Transaction): void {
    state = applyTransaction(state, tx)
    persist(state)
    emit()
  },
  /** Restores the demo seed, discarding any recorded activity. */
  reset(): void {
    state = seedState()
    persist(state)
    emit()
  },
}
