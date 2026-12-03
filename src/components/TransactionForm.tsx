import { FormEvent, useMemo, useState } from 'react'
import type { Account, Holding, Transaction, TransactionType } from '../types'

interface TransactionFormProps {
  accounts: Account[]
  holdings: Holding[]
  onSubmit: (tx: Omit<Transaction, 'id' | 'date'>) => void
}

interface FormState {
  type: TransactionType
  accountId: string
  toAccountId: string
  symbol: string
  quantity: string
  price: string
  amount: string
  note: string
}

interface Errors {
  accountId?: string
  toAccountId?: string
  symbol?: string
  quantity?: string
  price?: string
  amount?: string
}

const INITIAL: FormState = {
  type: 'buy',
  accountId: '',
  toAccountId: '',
  symbol: '',
  quantity: '',
  price: '',
  amount: '',
  note: '',
}

function parsePositive(value: string): number | undefined {
  const parsed = Number(value)
  return value !== '' && Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

/**
 * Pure validation for the form — returns one message per invalid field.
 * Oversell and insufficient-cash checks read the current positions.
 */
export function validate(
  form: FormState,
  holdings: Holding[],
): Errors {
  const errors: Errors = {}
  if (form.type === 'transfer') {
    if (!form.accountId) errors.accountId = 'Choose the source account.'
    if (!form.toAccountId) errors.toAccountId = 'Choose the destination account.'
    if (form.accountId && form.toAccountId && form.accountId === form.toAccountId) {
      errors.toAccountId = 'Choose two distinct accounts.'
    }
    const amount = parsePositive(form.amount)
    if (amount === undefined) {
      errors.amount = 'Amount must be greater than zero.'
    } else if (form.accountId) {
      const cash = holdings.find((h) => h.accountId === form.accountId && h.assetClass === 'cash')
      if (cash && amount > cash.quantity) {
        errors.amount = `Insufficient cash: the source account holds ${cash.quantity.toLocaleString('en-US')}.`
      }
    }
    return errors
  }

  if (!form.accountId) errors.accountId = 'Choose an account.'
  if (!form.symbol) errors.symbol = 'Choose a position.'
  const quantity = parsePositive(form.quantity)
  if (quantity === undefined) {
    errors.quantity = 'Quantity must be greater than zero.'
  } else if (form.type === 'sell' && form.accountId && form.symbol) {
    const held = holdings.find(
      (h) => h.accountId === form.accountId && h.symbol === form.symbol,
    )
    if (held && quantity > held.quantity) {
      errors.quantity = `Cannot sell more than the ${held.quantity.toLocaleString('en-US')} held.`
    }
  }
  if (parsePositive(form.price) === undefined) {
    errors.price = 'Price must be greater than zero.'
  }
  return errors
}

export function TransactionForm({ accounts, holdings, onSubmit }: TransactionFormProps) {
  const [form, setForm] = useState<FormState>(INITIAL)
  const [submitted, setSubmitted] = useState(false)

  const symbolsInAccount = useMemo(
    () => holdings.filter((h) => h.accountId === form.accountId && h.assetClass !== 'cash'),
    [holdings, form.accountId],
  )

  const errors = validate(form, holdings)
  const isValid = Object.keys(errors).length === 0

  const set = (patch: Partial<FormState>): void => setForm((f) => ({ ...f, ...patch }))

  const onTypeChange = (type: TransactionType): void => set({ type })

  const onAccountChange = (accountId: string): void => {
    // Keep the symbol only if the newly chosen account actually holds it.
    const stillHeld = holdings.some((h) => h.accountId === accountId && h.symbol === form.symbol)
    set(stillHeld ? { accountId } : { accountId, symbol: '' })
  }

  const onSubmitForm = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setSubmitted(true)
    if (!isValid) return
    if (form.type === 'transfer') {
      onSubmit({
        type: 'transfer',
        amount: Number(form.amount),
        accountId: form.accountId,
        toAccountId: form.toAccountId,
        note: form.note || undefined,
      })
    } else {
      onSubmit({
        type: form.type,
        symbol: form.symbol,
        quantity: Number(form.quantity),
        price: Number(form.price),
        amount: Number(form.quantity) * Number(form.price),
        accountId: form.accountId,
        note: form.note || undefined,
      })
    }
    setForm(INITIAL)
    setSubmitted(false)
  }

  // Errors show after a submit attempt, or as soon as the offending field has
  // content — otherwise a disabled submit button would hide why it is disabled.
  const FIELD_VALUES: Record<keyof Errors, string> = {
    accountId: form.accountId,
    toAccountId: form.toAccountId,
    symbol: form.symbol,
    quantity: form.quantity,
    price: form.price,
    amount: form.amount,
  }
  const show = (field: keyof Errors): boolean =>
    errors[field] !== undefined && (submitted || FIELD_VALUES[field] !== '')

  const tradeFields = form.type !== 'transfer'

  return (
    <form className="transaction-form" onSubmit={onSubmitForm} noValidate>
      <fieldset className="type-toggle" aria-label="Transaction type">
        {(['buy', 'sell', 'transfer'] as TransactionType[]).map((type) => (
          <label key={type} className={`type-option${form.type === type ? ' type-option-active' : ''}`}>
            <input
              type="radio"
              name="tx-type"
              value={type}
              checked={form.type === type}
              onChange={() => onTypeChange(type)}
            />
            {type[0].toUpperCase() + type.slice(1)}
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label className="field-label" htmlFor="tx-account">
          {form.type === 'transfer' ? 'From account' : 'Account'}
        </label>
        <select
          id="tx-account"
          className="select"
          value={form.accountId}
          onChange={(e) => onAccountChange(e.target.value)}
        >
          <option value="">Select an account…</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {show('accountId') && <p className="field-error">{errors.accountId}</p>}
      </div>

      {form.type === 'transfer' && (
        <div className="field">
          <label className="field-label" htmlFor="tx-to-account">
            To account
          </label>
          <select
            id="tx-to-account"
            className="select"
            value={form.toAccountId}
            onChange={(e) => set({ toAccountId: e.target.value })}
          >
            <option value="">Select an account…</option>
            {accounts
              .filter((a) => a.id !== form.accountId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
          {show('toAccountId') && <p className="field-error">{errors.toAccountId}</p>}
        </div>
      )}

      {tradeFields && (
        <>
          <div className="field">
            <label className="field-label" htmlFor="tx-symbol">
              Symbol
            </label>
            <select
              id="tx-symbol"
              className="select"
              value={form.symbol}
              onChange={(e) => set({ symbol: e.target.value })}
            >
              <option value="">Select a position…</option>
              {symbolsInAccount.map((h) => (
                <option key={h.id} value={h.symbol}>
                  {h.symbol} — {h.name}
                </option>
              ))}
            </select>
            {show('symbol') && <p className="field-error">{errors.symbol}</p>}
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label" htmlFor="tx-quantity">
                Quantity
              </label>
              <input
                id="tx-quantity"
                className="input"
                type="number"
                min="0"
                step="any"
                value={form.quantity}
                onChange={(e) => set({ quantity: e.target.value })}
              />
              {show('quantity') && <p className="field-error">{errors.quantity}</p>}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tx-price">
                Price
              </label>
              <input
                id="tx-price"
                className="input"
                type="number"
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => set({ price: e.target.value })}
              />
              {show('price') && <p className="field-error">{errors.price}</p>}
            </div>
          </div>
        </>
      )}

      {form.type === 'transfer' && (
        <div className="field">
          <label className="field-label" htmlFor="tx-amount">
            Amount
          </label>
          <input
            id="tx-amount"
            className="input"
            type="number"
            min="0"
            step="any"
            value={form.amount}
            onChange={(e) => set({ amount: e.target.value })}
          />
          {show('amount') && <p className="field-error">{errors.amount}</p>}
        </div>
      )}

      <div className="field">
        <label className="field-label" htmlFor="tx-note">
          Note (optional)
        </label>
        <input
          id="tx-note"
          className="input"
          type="text"
          value={form.note}
          onChange={(e) => set({ note: e.target.value })}
        />
      </div>

      <button type="submit" className="btn btn-primary" disabled={!isValid}>
        Record {form.type}
      </button>
    </form>
  )
}
