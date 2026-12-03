import type { Account, AppState, Holding, PricePoint } from '../types'

const MONTHS = [
  '2025-12-31',
  '2026-01-31',
  '2026-02-28',
  '2026-03-31',
  '2026-04-30',
  '2026-05-31',
  '2026-06-30',
  '2026-07-31',
  '2026-08-31',
  '2026-09-30',
  '2026-10-31',
  '2026-11-30',
]

/** Builds a monthly price series from a starting price and per-month percent moves. */
function priceSeries(start: number, moves: number[]): PricePoint[] {
  const prices: number[] = []
  for (let i = 0; i < MONTHS.length; i++) {
    const previous = i === 0 ? start : prices[i - 1]
    prices.push(round2(i === 0 ? start : previous * (1 + moves[i - 1] / 100)))
  }
  return MONTHS.map((date, i) => ({ date, price: prices[i] }))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

const accounts: Account[] = [
  { id: 'acc-brokerage', name: 'Brokerage', type: 'brokerage' },
  { id: 'acc-retirement', name: 'Retirement 401(k)', type: 'retirement' },
  { id: 'acc-cash', name: 'High-Yield Savings', type: 'cash' },
]

function holding(
  id: string,
  accountId: string,
  symbol: string,
  name: string,
  assetClass: Holding['assetClass'],
  quantity: number,
  costBasis: number,
  priceHistory: PricePoint[],
): Holding {
  return {
    id,
    accountId,
    symbol,
    name,
    assetClass,
    quantity,
    costBasis,
    currentPrice: priceHistory[priceHistory.length - 1].price,
    priceHistory,
  }
}

const vti = priceSeries(252.4, [1.8, 2.4, -0.9, 1.2, 0.8, 2.1, 1.6, -1.4, 2.3, 1.9, 1.1])
const aapl = priceSeries(248.6, [-1.2, 3.1, -2.4, 1.5, -0.7, 2.2, -1.8, 0.9, -2.9, 1.4, -0.6])
const msft = priceSeries(421.3, [2.2, 1.7, 0.6, -1.1, 2.8, 1.3, 0.9, -0.8, 2.4, 1.6, 0.7])
const bnd = priceSeries(72.6, [0.3, 0.1, -0.2, 0.4, 0.2, -0.1, 0.3, 0.1, -0.3, 0.2, 0.1])
const btc = priceSeries(61200, [8.4, -12.2, 15.6, -6.3, 9.8, 22.4, -14.1, 5.2, 11.7, -3.8, 6.4])
const usd: PricePoint[] = [{ date: MONTHS[0], price: 1 }]

export function seedState(): AppState {
  const holdings: Holding[] = [
    holding('h-vti-brk', 'acc-brokerage', 'VTI', 'Vanguard Total Stock Market ETF', 'etf', 50, 244.9, vti),
    holding('h-aapl-brk', 'acc-brokerage', 'AAPL', 'Apple Inc.', 'equity', 40, 236.15, aapl),
    holding('h-msft-brk', 'acc-brokerage', 'MSFT', 'Microsoft Corporation', 'equity', 25, 415.6, msft),
    holding('h-btc-brk', 'acc-brokerage', 'BTC', 'Bitcoin', 'crypto', 0.35, 52400, btc),
    holding('h-usd-brk', 'acc-brokerage', 'USD', 'Cash', 'cash', 850, 1, usd),
    holding('h-vti-ret', 'acc-retirement', 'VTI', 'Vanguard Total Stock Market ETF', 'etf', 30, 238.2, vti),
    holding('h-bnd-ret', 'acc-retirement', 'BND', 'Vanguard Total Bond Market ETF', 'bond', 120, 74.1, bnd),
    holding('h-usd-ret', 'acc-retirement', 'USD', 'Cash', 'cash', 1200, 1, usd),
    holding('h-usd-cash', 'acc-cash', 'USD', 'Cash', 'cash', 12500, 1, usd),
  ]
  return { accounts, holdings, transactions: [] }
}
