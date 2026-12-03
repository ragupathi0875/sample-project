import type { ReactNode } from 'react'

interface SummaryCardProps {
  label: string
  value: ReactNode
  delta?: ReactNode
}

export function SummaryCard({ label, value, delta }: SummaryCardProps) {
  return (
    <div className="summary-card">
      <span className="summary-label">{label}</span>
      <span className="summary-value">{value}</span>
      {delta !== undefined && <span className="summary-delta">{delta}</span>}
    </div>
  )
}
