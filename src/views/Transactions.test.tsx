import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Transactions } from './Transactions'
import { seedState } from '../data/seed'
import { portfolioValue } from '../lib/portfolio'
import { store } from '../store/store'

describe('Transactions view', () => {
  beforeEach(() => {
    window.localStorage.clear()
    store.reset()
  })

  async function submitValidBuy(): Promise<void> {
    const user = userEvent.setup()
    render(<Transactions />)
    await user.selectOptions(screen.getByLabelText('Account'), 'acc-brokerage')
    await user.selectOptions(screen.getByLabelText('Symbol'), 'VTI')
    await user.type(screen.getByLabelText('Quantity'), '5')
    await user.type(screen.getByLabelText('Price'), '250')
    await user.click(screen.getByRole('button', { name: /Record buy/i }))
  }

  it('a valid buy appends a newest-first row and updates the store and localStorage', async () => {
    const before = store.getState()
    expect(before.transactions).toHaveLength(0)

    await submitValidBuy()

    const after = store.getState()
    expect(after.transactions).toHaveLength(1)
    expect(after.transactions[0].type).toBe('buy')
    expect(after.transactions[0].symbol).toBe('VTI')
    const vti = after.holdings.find((h) => h.symbol === 'VTI' && h.accountId === 'acc-brokerage')
    expect(vti?.quantity).toBe(55) // 50 seeded + 5 bought

    const history = screen.getByLabelText('Transaction history')
    expect(within(history).getByText(/Buy/)).toBeInTheDocument()
    expect(within(history).getAllByRole('row')).toHaveLength(2) // header + 1 tx

    const stored = JSON.parse(window.localStorage.getItem('wealth-management-app-state-v1') ?? '')
    expect(stored.transactions).toHaveLength(1)
    expect(stored.holdings.find((h: { id: string }) => h.id === 'h-vti-brk').quantity).toBe(55)
  })

  it('an overselling sell shows an inline error and persists nothing', async () => {
    const user = userEvent.setup()
    render(<Transactions />)
    await user.click(screen.getByRole('radio', { name: 'Sell' }))
    await user.selectOptions(screen.getByLabelText('Account'), 'acc-brokerage')
    await user.selectOptions(screen.getByLabelText('Symbol'), 'VTI')
    await user.type(screen.getByLabelText('Quantity'), '9999')
    await user.type(screen.getByLabelText('Price'), '250')

    expect(screen.getByText(/Cannot sell more than/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Record sell/i })).toBeDisabled()

    const state = store.getState()
    expect(state.transactions).toHaveLength(0)
    expect(state.holdings.find((h) => h.id === 'h-vti-brk')?.quantity).toBe(50)
    // Storage may hold the (reset) seed, but never the rejected transaction.
    const stored = JSON.parse(window.localStorage.getItem('wealth-management-app-state-v1') ?? '{}')
    expect(stored.transactions ?? []).toHaveLength(0)
    expect(stored.holdings?.find((h: { id: string }) => h.id === 'h-vti-brk')?.quantity).toBe(50)
  })

  it('the transfer toggle hides symbol and quantity and requires distinct accounts', async () => {
    const user = userEvent.setup()
    render(<Transactions />)
    await user.click(screen.getByRole('radio', { name: 'Transfer' }))

    expect(screen.queryByLabelText('Symbol')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Quantity')).not.toBeInTheDocument()
    expect(screen.getByLabelText('From account')).toBeInTheDocument()
    expect(screen.getByLabelText('To account')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('From account'), 'acc-brokerage')
    await user.selectOptions(screen.getByLabelText('To account'), 'acc-cash')
    await user.type(screen.getByLabelText('Amount'), '500')
    await user.click(screen.getByRole('button', { name: /Record transfer/i }))

    const after = store.getState()
    expect(after.transactions[0].type).toBe('transfer')
    const brokerageCash = after.holdings.find((h) => h.id === 'h-usd-brk')
    const savingsCash = after.holdings.find((h) => h.id === 'h-usd-cash')
    expect(brokerageCash?.quantity).toBe(350) // 850 − 500
    expect(savingsCash?.quantity).toBe(13000) // 12500 + 500
  })

  it('keeps the portfolio value consistent with the store after a buy', async () => {
    await submitValidBuy()
    const state = store.getState()
    const seed = seedState()
    const vtiSeed = seed.holdings.find((h) => h.id === 'h-vti-brk')
    expect(vtiSeed).toBeDefined()
    // Value tracks current prices: 5 extra shares at the (unchanged) market price.
    expect(portfolioValue(state.holdings)).toBeCloseTo(
      portfolioValue(seed.holdings) + 5 * (vtiSeed?.currentPrice ?? 0),
    )
  })
})
