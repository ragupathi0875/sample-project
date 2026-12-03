import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dashboard } from './Dashboard'
import { seedState } from '../data/seed'
import { formatCurrency } from '../lib/format'
import { portfolioValue } from '../lib/portfolio'
import type { AppState } from '../types'

const navigate = (): void => undefined

describe('Dashboard', () => {
  it('renders the total value equal to portfolioValue(seed)', () => {
    const state: AppState = seedState()
    render(<Dashboard state={state} onNavigate={navigate} />)
    expect(screen.getByText(formatCurrency(portfolioValue(state.holdings)))).toBeInTheDocument()
    expect(screen.getByText(String(state.holdings.length))).toBeInTheDocument()
  })

  it('renders an allocation legend with all asset classes', () => {
    const state: AppState = seedState()
    render(<Dashboard state={state} onNavigate={navigate} />)
    const legend = screen.getAllByRole('list').find((ul) => ul.className === 'donut-legend')
    expect(legend).toBeDefined()
    const classes = legend ? Array.from(legend.querySelectorAll('.legend-label')).map((el) => el.textContent) : []
    expect(classes).toEqual(expect.arrayContaining(['equity', 'bond', 'etf', 'crypto', 'cash']))
  })

  it('renders the performance chart container', () => {
    const state: AppState = seedState()
    render(<Dashboard state={state} onNavigate={navigate} />)
    expect(screen.getByTestId('performance-chart')).toBeInTheDocument()
    expect(screen.getByTestId('allocation-donut')).toBeInTheDocument()
  })

  it('shows the empty state when there are no positions', () => {
    const state: AppState = { ...seedState(), holdings: [] }
    render(<Dashboard state={state} onNavigate={navigate} />)
    expect(screen.getByText('No positions yet')).toBeInTheDocument()
  })
})
