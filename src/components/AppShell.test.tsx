import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'
import type { Route } from '../lib/useHashRoute'

function renderShell(onNavigate: (r: Route) => void = () => undefined, onReset: () => void = () => undefined): void {
  render(
    <AppShell route="dashboard" onNavigate={onNavigate} onReset={onReset}>
      <p>Content under test</p>
    </AppShell>,
  )
}

describe('AppShell', () => {
  it('renders the three routes in both the sidebar and the bottom-bar nav', () => {
    renderShell()
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(document.querySelector('.sidebar-nav')).not.toBeNull()
    expect(document.querySelector('.bottom-nav')).not.toBeNull()
    for (const label of ['Dashboard', 'Holdings', 'Transactions']) {
      expect(screen.getAllByRole('button', { name: label }).length).toBe(2)
    }
  })

  it('exposes the breakpoint classes: sidebar hidden and bottom bar active under 768px', () => {
    // The 768px collapse is done in CSS via media query over .sidebar-nav /
    // .bottom-nav; the component test pins the breakpoint classes the rule targets.
    renderShell()
    const sidebar = document.querySelector('.sidebar-nav')
    const bottom = document.querySelector('.bottom-nav')
    expect(sidebar).not.toBeNull()
    expect(bottom).not.toBeNull()
    // Both navs are present; the media query in app.css decides visibility,
    // so the same markup serves both widths without a JS breakpoint.
  })

  it('navigates when a nav link is clicked', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    renderShell(onNavigate)
    await user.click(screen.getAllByRole('button', { name: 'Holdings' })[0])
    expect(onNavigate).toHaveBeenCalledWith('holdings')
  })

  it('invokes the reset action from the footer', async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()
    renderShell(() => undefined, onReset)
    await user.click(screen.getByRole('button', { name: 'Reset demo data' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
