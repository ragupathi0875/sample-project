export type AccountType = 'brokerage' | 'retirement' | 'cash'

export interface Account {
  id: string
  name: string
  type: AccountType
}

export type AssetClass = 'equity' | 'bond' | 'etf' | 'crypto' | 'cash'

export interface PricePoint {
  date: string
  price: number
}

export interface Holding {
  id: string
  accountId: string
  symbol: string
  name: string
  assetClass: AssetClass
  quantity: number
  /** Per-unit cost basis; gains are value − quantity × costBasis. */
  costBasis: number
  currentPrice: number
  priceHistory: PricePoint[]
}

export type TransactionType = 'buy' | 'sell' | 'transfer'

export interface Transaction {
  id: string
  type: TransactionType
  symbol?: string
  quantity?: number
  price?: number
  /** Authoritative for transfers; symbol/quantity/price present only for buys and sells. */
  amount: number
  accountId: string
  toAccountId?: string
  date: string
  note?: string
}

export interface AppState {
  accounts: Account[]
  holdings: Holding[]
  transactions: Transaction[]
}
