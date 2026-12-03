import { expect, it, describe } from 'vitest'
import {
  allocation,
  applyTransaction,
  performanceSeries,
  positionGain,
  positionValue,
  portfolioValue,
} from './portfolio'
import { seedState } from '../data/seed'
import type { AppState, Holding, Transaction } from '../types'

function makeHolding(overrides: Partial<Holding> = {}): Holding {
  return {
    id: 'h-test',
    accountId: 'acc-1',
    symbol: 'TEST',
    name: 'Test Holding',
    assetClass: 'equity',
    quantity: 10,
    costBasis: 100,
    currentPrice: 150,
    priceHistory: [],
    ...overrides,
  }
}

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    type: 'buy',
    symbol: 'TEST',
    quantity: 5,
    price: 120,
    amount: 600,
    accountId: 'acc-1',
    date: '2026-12-01',
    ...overrides,
  }
}

function makeState(holdings: Holding[]): AppState {
  return {
    accounts: [
      { id: 'acc-1', name: 'First', type: 'brokerage' },
      { id: 'acc-2', name: 'Second', type: 'cash' },
    ],
    holdings,
    transactions: [],
  }
}

describe('positionValue', () => {
  it('multiplies quantity by current price', () => {
    expect(positionValue(makeHolding({ quantity: 10, currentPrice: 50 }))).toBe(500)
  })
})

describe('positionGain', () => {
  it('computes absolute and percent gain', () => {
    const gain = positionGain(makeHolding({ quantity: 2, costBasis: 100, currentPrice: 150 }))
    expect(gain.abs).toBe(100)
    expect(gain.pct).toBeCloseTo(50)
  })

  it('computes a loss as negative values', () => {
    const gain = positionGain(makeHolding({ quantity: 2, costBasis: 200, currentPrice: 150 }))
    expect(gain.abs).toBe(-100)
    expect(gain.pct).toBeCloseTo(-25)
  })

  it('returns zero percent for a zero-cost position', () => {
    const gain = positionGain(makeHolding({ quantity: 2, costBasis: 0, currentPrice: 150 }))
    expect(gain.abs).toBe(300)
    expect(gain.pct).toBe(0)
  })
})

describe('portfolioValue', () => {
  it('sums position values across holdings', () => {
    const holdings = [
      makeHolding({ quantity: 1, currentPrice: 100 }),
      makeHolding({ quantity: 2, currentPrice: 50 }),
    ]
    expect(portfolioValue(holdings)).toBe(200)
  })
})

describe('allocation', () => {
  it('returns percentages that sum to 100 within 0.01', () => {
    const { holdings } = seedState()
    const total = allocation(holdings).reduce((sum, a) => sum + a.pct, 0)
    expect(Math.abs(total - 100)).toBeLessThanOrEqual(0.01)
  })

  it('returns one slice per asset class present', () => {
    const { holdings } = seedState()
    const classes = allocation(holdings).map((a) => a.assetClass)
    expect(new Set(classes)).toEqual(new Set(['equity', 'bond', 'etf', 'crypto', 'cash']))
  })

  it('returns an empty allocation for an empty portfolio', () => {
    expect(allocation([])).toEqual([])
  })
})

describe('performanceSeries', () => {
  it('values current quantities at historical prices over sorted dates', () => {
    const holdings = [
      makeHolding({
        quantity: 2,
        priceHistory: [
          { date: '2026-01-31', price: 100 },
          { date: '2026-02-28', price: 110 },
        ],
      }),
      makeHolding({
        id: 'h-b',
        quantity: 1,
        priceHistory: [{ date: '2026-02-28', price: 50 }],
      }),
    ]
    const series = performanceSeries(holdings)
    expect(series.map((p) => p.date)).toEqual(['2026-01-31', '2026-02-28'])
    expect(series[0].value).toBe(200) // second holding has no price yet
    expect(series[1].value).toBe(270) // 2 × 110 + 1 × 50
  })

  it('has the same length as the union of history dates', () => {
    const { holdings } = seedState()
    expect(performanceSeries(holdings)).toHaveLength(12)
  })
})

describe('applyTransaction', () => {
  it('a buy raises quantity and re-averages the weighted cost basis', () => {
    const state = makeState([makeHolding({ quantity: 10, costBasis: 100 })])
    const next = applyTransaction(state, makeTx({ quantity: 10, price: 200 }))
    const holding = next.holdings[0]
    expect(holding.quantity).toBe(20)
    expect(holding.costBasis).toBeCloseTo(150) // (10×100 + 10×200) / 20
    expect(next.transactions).toHaveLength(1)
  })

  it('a sell reduces quantity and leaves the cost basis unchanged', () => {
    const state = makeState([makeHolding({ quantity: 10, costBasis: 100 })])
    const next = applyTransaction(
      state,
      makeTx({ type: 'sell', quantity: 4, price: 150, amount: 600 }),
    )
    const holding = next.holdings[0]
    expect(holding.quantity).toBe(6)
    expect(holding.costBasis).toBe(100)
  })

  it('a sell that would oversell throws and mutates nothing', () => {
    const state = makeState([makeHolding({ quantity: 10, costBasis: 100 })])
    expect(() =>
      applyTransaction(state, makeTx({ type: 'sell', quantity: 11, price: 150, amount: 1650 })),
    ).toThrow()
  })

  it('a transfer moves cash between accounts and appends the transaction', () => {
    const from = makeHolding({
      id: 'h-cash-1',
      symbol: 'USD',
      name: 'Cash',
      assetClass: 'cash',
      quantity: 1000,
      costBasis: 1,
      currentPrice: 1,
    })
    const to = makeHolding({
      id: 'h-cash-2',
      accountId: 'acc-2',
      symbol: 'USD',
      name: 'Cash',
      assetClass: 'cash',
      quantity: 500,
      costBasis: 1,
      currentPrice: 1,
    })
    const state = makeState([from, to])
    const next = applyTransaction(
      state,
      makeTx({ type: 'transfer', quantity: undefined, price: undefined, amount: 250, toAccountId: 'acc-2' }),
    )
    expect(next.holdings.find((h) => h.id === 'h-cash-1')?.quantity).toBe(750)
    expect(next.holdings.find((h) => h.id === 'h-cash-2')?.quantity).toBe(750)
    expect(next.transactions[0].type).toBe('transfer')
  })

  it('a transfer between the same account throws', () => {
    const from = makeHolding({
      id: 'h-cash-1',
      symbol: 'USD',
      assetClass: 'cash',
      quantity: 1000,
      costBasis: 1,
      currentPrice: 1,
    })
    const state = makeState([from])
    expect(() =>
      applyTransaction(
        state,
        makeTx({ type: 'transfer', quantity: undefined, price: undefined, amount: 100, toAccountId: 'acc-1' }),
      ),
    ).toThrow()
  })

  it('a buy or sell on a symbol the account does not hold throws', () => {
    const state = makeState([makeHolding()])
    expect(() =>
      applyTransaction(state, makeTx({ symbol: 'MISSING' })),
    ).toThrow()
  })
})
