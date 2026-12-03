import type { Account, Transaction } from '../types'
import { formatCurrency } from '../lib/format'

interface TransactionListProps {
  transactions: Transaction[]
  accounts: Account[]
}

const TYPE_LABELS: Record<Transaction['type'], string> = {
  buy: 'Buy',
  sell: 'Sell',
  transfer: 'Transfer',
}

function describeRoute(tx: Transaction, accounts: Account[]): string {
  const names = new Map(accounts.map((a) => [a.id, a.name]))
  if (tx.type === 'transfer') {
    return `${names.get(tx.accountId) ?? tx.accountId} → ${names.get(tx.toAccountId ?? '') ?? tx.toAccountId ?? ''}`
  }
  return tx.symbol ?? ''
}

export function TransactionList({ transactions, accounts }: TransactionListProps) {
  if (transactions.length === 0) {
    return <p className="chart-empty">No transactions recorded yet.</p>
  }
  return (
    <div className="table-scroll">
      <table className="transactions-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Type</th>
            <th scope="col">Symbol / Route</th>
            <th scope="col" className="numeric">
              Quantity
            </th>
            <th scope="col" className="numeric">
              Amount
            </th>
            <th scope="col">Note</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.id}>
              <td>{tx.date}</td>
              <td>
                <span className={`type-badge type-${tx.type}`}>{TYPE_LABELS[tx.type]}</span>
              </td>
              <td>{describeRoute(tx, accounts)}</td>
              <td className="numeric">
                {tx.quantity !== undefined ? tx.quantity.toLocaleString('en-US') : '—'}
              </td>
              <td className="numeric">{formatCurrency(tx.amount)}</td>
              <td>{tx.note ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
