import type { AppState, AssetClass, Holding, Transaction } from '../types'

export function positionValue(h: Holding): number {
  return h.quantity * h.currentPrice
}

export function positionGain(h: Holding): { abs: number; pct: number } {
  const cost = h.quantity * h.costBasis
  const abs = positionValue(h) - cost
  const pct = cost === 0 ? 0 : (abs / cost) * 100
  return { abs, pct }
}

export function portfolioValue(holdings: Holding[]): number {
  return holdings.reduce((total, h) => total + positionValue(h), 0)
}

export function allocation(holdings: Holding[]): { assetClass: AssetClass; pct: number }[] {
  const total = portfolioValue(holdings)
  if (total === 0) return []
  const valueByClass = new Map<AssetClass, number>()
  for (const h of holdings) {
    valueByClass.set(h.assetClass, (valueByClass.get(h.assetClass) ?? 0) + positionValue(h))
  }
  return [...valueByClass.entries()]
    .map(([assetClass, value]) => ({ assetClass, pct: (value / total) * 100 }))
    .sort((a, b) => b.pct - a.pct)
}

function priceAtOrBefore(h: Holding, date: string): number | undefined {
  let price: number | undefined
  for (const point of h.priceHistory) {
    if (point.date <= date) {
      price = point.price
    } else {
      break
    }
  }
  return price
}

/**
 * Portfolio value recomputed at each historical price date, holding current
 * quantities constant (v1 semantics — past positions are not reconstructed
 * from the transaction log).
 */
export function performanceSeries(holdings: Holding[]): { date: string; value: number }[] {
  const dates = new Set<string>()
  for (const h of holdings) {
    for (const point of h.priceHistory) dates.add(point.date)
  }
  const sortedDates = [...dates].sort()
  return sortedDates.map((date) => {
    let value = 0
    for (const h of holdings) {
      const price = priceAtOrBefore(h, date)
      if (price !== undefined) value += h.quantity * price
    }
    return { date, value }
  })
}

export function applyTransaction(state: AppState, tx: Transaction): AppState {
  switch (tx.type) {
    case 'buy':
      return applyBuy(state, tx)
    case 'sell':
      return applySell(state, tx)
    case 'transfer':
      return applyTransfer(state, tx)
  }
}

function requireHolding(state: AppState, accountId: string, symbol: string): Holding {
  const holding = state.holdings.find((h) => h.accountId === accountId && h.symbol === symbol)
  if (!holding) {
    throw new Error(`No ${symbol} position in the selected account`)
  }
  return holding
}

function withTransaction(state: AppState, tx: Transaction, holdings: Holding[]): AppState {
  return { ...state, holdings, transactions: [tx, ...state.transactions] }
}

function replaceHolding(holdings: Holding[], updated: Holding): Holding[] {
  return holdings.map((h) => (h.id === updated.id ? updated : h))
}

function applyBuy(state: AppState, tx: Transaction): AppState {
  const { quantity, price } = requireTradeFields(tx)
  const holding = requireHolding(state, tx.accountId, tx.symbol ?? '')
  const newQuantity = holding.quantity + quantity
  // Weighted-average cost basis across the combined position
  const costBasis =
    (holding.quantity * holding.costBasis + quantity * price) / newQuantity
  const updated: Holding = { ...holding, quantity: newQuantity, costBasis }
  return withTransaction(state, tx, replaceHolding(state.holdings, updated))
}

function applySell(state: AppState, tx: Transaction): AppState {
  const { quantity } = requireTradeFields(tx)
  const holding = requireHolding(state, tx.accountId, tx.symbol ?? '')
  if (quantity > holding.quantity) {
    throw new Error(
      `Cannot sell ${quantity} ${tx.symbol}: the position only holds ${holding.quantity}`,
    )
  }
  const updated: Holding = { ...holding, quantity: holding.quantity - quantity }
  return withTransaction(state, tx, replaceHolding(state.holdings, updated))
}

function cashHolding(state: AppState, accountId: string): Holding | undefined {
  return state.holdings.find((h) => h.accountId === accountId && h.assetClass === 'cash')
}

function applyTransfer(state: AppState, tx: Transaction): AppState {
  if (!(tx.amount > 0)) {
    throw new Error('A transfer requires an amount greater than zero')
  }
  if (!tx.toAccountId || tx.toAccountId === tx.accountId) {
    throw new Error('A transfer requires two distinct accounts')
  }
  const from = cashHolding(state, tx.accountId)
  if (!from) throw new Error('The source account has no cash position')
  if (from.quantity < tx.amount) {
    throw new Error(
      `Insufficient cash: the source account holds ${from.quantity}`,
    )
  }
  const fromUpdated: Holding = { ...from, quantity: from.quantity - tx.amount }
  const to = cashHolding(state, tx.toAccountId)
  let holdings: Holding[]
  if (to) {
    holdings = replaceHolding(
      replaceHolding(state.holdings, fromUpdated),
      { ...to, quantity: to.quantity + tx.amount },
    )
  } else {
    const newCash: Holding = {
      id: `cash-${tx.toAccountId}`,
      accountId: tx.toAccountId,
      symbol: 'USD',
      name: 'Cash',
      assetClass: 'cash',
      quantity: tx.amount,
      costBasis: 1,
      currentPrice: 1,
      priceHistory: [],
    }
    holdings = [...replaceHolding(state.holdings, fromUpdated), newCash]
  }
  return withTransaction(state, tx, holdings)
}

function requireTradeFields(tx: Transaction): { quantity: number; price: number } {
  const { quantity, price } = tx
  if (quantity === undefined || price === undefined || quantity <= 0 || price <= 0) {
    throw new Error('A buy or sell requires a positive quantity and price')
  }
  return { quantity, price }
}
