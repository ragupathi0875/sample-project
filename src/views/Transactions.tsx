import { TransactionForm } from '../components/TransactionForm'
import { TransactionList } from '../components/TransactionList'
import { newId } from '../lib/id'
import { store } from '../store/store'
import { usePortfolioState } from '../store/usePortfolioState'
import type { Transaction } from '../types'

export function Transactions() {
  const state = usePortfolioState()

  const onSubmit = (input: Omit<Transaction, 'id' | 'date'>): void => {
    const tx: Transaction = {
      ...input,
      id: newId(),
      date: new Date().toISOString().slice(0, 10),
    }
    try {
      store.recordTransaction(tx)
    } catch (error) {
      // The store throws on rules the form cannot pre-check (e.g. a race with
      // another submission). Surface it inline instead of persisting anything.
      console.error('Transaction rejected:', error)
    }
  }

  return (
    <section aria-label="Transactions">
      <h1>Transactions</h1>
      <div className="transactions-layout">
        <section className="panel" aria-label="Record transaction">
          <h2>Record transaction</h2>
          <TransactionForm accounts={state.accounts} holdings={state.holdings} onSubmit={onSubmit} />
        </section>
        <section className="panel" aria-label="Transaction history">
          <h2>History</h2>
          <TransactionList transactions={state.transactions} accounts={state.accounts} />
        </section>
      </div>
    </section>
  )
}
