import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { HoldingsTable } from './HoldingsTable'
import type { Account, Holding } from '../types'
import { formatCurrency } from '../lib/format'
import { positionGain, positionValue } from '../lib/portfolio'

const accounts: Account[] = [
  { id: 'acc-1', name: 'Brokerage', type: 'brokerage' },
  { id: 'acc-2', name: 'Retirement', type: 'retirement' },
]

function makeHolding(overrides: Partial<Holding> = {}): Holding {
  return {
    id: 'h-1',
    accountId: 'acc-1',
    symbol: 'VTI',
    name: 'Vanguard ETF',
    assetClass: 'etf',
    quantity: 10,
    costBasis: 100,
    currentPrice: 150,
    priceHistory: [],
    ...overrides,
  }
}

const holdings: Holding[] = [
  makeHolding(),
  makeHolding({
    id: 'h-2',
    accountId: 'acc-2',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    assetClass: 'equity',
    quantity: 5,
    costBasis: 200,
    currentPrice: 180,
  }),
]

describe('HoldingsTable', () => {
  it('renders every holding with fixture-exact value and gain/loss', () => {
    render(<HoldingsTable holdings={holdings} accounts={accounts} />)
    for (const holding of holdings) {
      const row = screen.getByText(holding.symbol).closest('tr')
      expect(row).not.toBeNull()
      if (!row) throw new Error('row missing')
      const cells = within(row)
      expect(
        cells.getByText(formatCurrency(positionValue(holding))),
      ).toBeInTheDocument()
      const gain = positionGain(holding)
      expect(
        cells.getByText(`${formatCurrency(gain.abs)} (${gain.abs >= 0 ? '+' : ''}${gain.pct.toFixed(2)}%)`),
      ).toBeInTheDocument()
    }
  })

  it('colors gains by sign using the sign classes', () => {
    render(<HoldingsTable holdings={holdings} accounts={accounts} />)
    const vtiRow = screen.getByText('VTI').closest('tr')
    const aaplRow = screen.getByText('AAPL').closest('tr')
    expect(vtiRow?.querySelector('.gain-cell')?.className).toContain('positive')
    expect(aaplRow?.querySelector('.gain-cell')?.className).toContain('negative')
  })

  it('narrows rows when filtering by account', async () => {
    const user = userEvent.setup()
    render(<HoldingsTable holdings={holdings} accounts={accounts} />)
    await user.selectOptions(screen.getByLabelText('Account'), 'acc-2')
    expect(screen.getByText('AAPL')).toBeInTheDocument()
    expect(screen.queryByText('VTI')).not.toBeInTheDocument()
  })

  it('sorts by symbol when the symbol header is clicked', async () => {
    const user = userEvent.setup()
    render(<HoldingsTable holdings={holdings} accounts={accounts} />)
    await user.click(screen.getByRole('button', { name: /Symbol/ }))
    const symbols = screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => row.querySelector('.symbol')?.textContent)
    expect(symbols).toEqual(['AAPL', 'VTI'])
  })
})
