import { useMemo, useState } from 'react'
import type { Account, Holding } from '../types'
import { formatCurrency, formatPercent } from '../lib/format'
import { positionGain, positionValue } from '../lib/portfolio'

type SortKey = 'symbol' | 'account' | 'assetClass' | 'quantity' | 'currentPrice' | 'value' | 'gain'
type SortDirection = 'asc' | 'desc'

interface HoldingsTableProps {
  holdings: Holding[]
  accounts: Account[]
}

interface Row {
  holding: Holding
  accountName: string
  value: number
  gain: { abs: number; pct: number }
}

function buildRows(holdings: Holding[], accounts: Account[]): Row[] {
  const accountNames = new Map(accounts.map((a) => [a.id, a.name]))
  return holdings.map((holding) => ({
    holding,
    accountName: accountNames.get(holding.accountId) ?? holding.accountId,
    value: positionValue(holding),
    gain: positionGain(holding),
  }))
}

function compareRows(a: Row, b: Row, key: SortKey): number {
  switch (key) {
    case 'symbol':
      return a.holding.symbol.localeCompare(b.holding.symbol)
    case 'account':
      return a.accountName.localeCompare(b.accountName)
    case 'assetClass':
      return a.holding.assetClass.localeCompare(b.holding.assetClass)
    case 'quantity':
      return a.holding.quantity - b.holding.quantity
    case 'currentPrice':
      return a.holding.currentPrice - b.holding.currentPrice
    case 'value':
      return a.value - b.value
    case 'gain':
      return a.gain.abs - b.gain.abs
  }
}

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'symbol', label: 'Symbol' },
  { key: 'account', label: 'Account' },
  { key: 'assetClass', label: 'Asset class' },
  { key: 'quantity', label: 'Quantity', numeric: true },
  { key: 'currentPrice', label: 'Price', numeric: true },
  { key: 'value', label: 'Value', numeric: true },
  { key: 'gain', label: 'Gain / Loss', numeric: true },
]

export function HoldingsTable({ holdings, accounts }: HoldingsTableProps) {
  const [accountFilter, setAccountFilter] = useState<string>('all')
  const [sortKey, setSortKey] = useState<SortKey>('value')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const rows = useMemo(() => {
    const filtered =
      accountFilter === 'all' ? holdings : holdings.filter((h) => h.accountId === accountFilter)
    return buildRows(filtered, accounts)
      .sort((a, b) => {
        const compared = compareRows(a, b, sortKey)
        return sortDirection === 'asc' ? compared : -compared
      })
  }, [holdings, accounts, accountFilter, sortKey, sortDirection])

  const onSort = (key: SortKey): void => {
    if (key === sortKey) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'symbol' || key === 'account' || key === 'assetClass' ? 'asc' : 'desc')
    }
  }

  return (
    <div className="table-toolbar">
      <label className="field-label" htmlFor="account-filter">
        Account
      </label>
      <select
        id="account-filter"
        className="select"
        value={accountFilter}
        onChange={(e) => setAccountFilter(e.target.value)}
      >
        <option value="all">All accounts</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <div className="table-scroll">
        <table className="holdings-table">
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={col.numeric ? 'numeric' : undefined}
                  aria-sort={
                    sortKey === col.key
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <button type="button" className="th-sort" onClick={() => onSort(col.key)}>
                    {col.label}
                    {sortKey === col.key ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.holding.id}>
                <td>
                  <span className="symbol">{row.holding.symbol}</span>
                  <span className="holding-name">{row.holding.name}</span>
                </td>
                <td>{row.accountName}</td>
                <td>{row.holding.assetClass}</td>
                <td className="numeric">{row.holding.quantity.toLocaleString('en-US')}</td>
                <td className="numeric">{formatCurrency(row.holding.currentPrice)}</td>
                <td className="numeric">{formatCurrency(row.value)}</td>
                <td className={`numeric gain-cell ${row.gain.abs >= 0 ? 'positive' : 'negative'}`}>
                  {formatCurrency(row.gain.abs)} ({formatPercent(row.gain.pct)})
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
