# Wealth Manager (v1)

A client-only single-page app for tracking a personal portfolio: dashboard,
holdings, and transactions, backed by in-app mock data.

- **Start:** `npm ci && npm run dev` → http://localhost:5173
- **Build:** `npm run build` (production bundle in `dist/`)
- **Tests:** `npm test` (Vitest + React Testing Library)

No environment variables, no secrets, no backend.

## Structure

- `src/types.ts` — Account / Holding / Transaction data model
- `src/lib/portfolio.ts` — pure portfolio math (value, gain, allocation, performance series, transaction application)
- `src/data/seed.ts` — deterministic mock data with ~12 months of monthly price history
- `src/store/` — store with subscribe + localStorage persistence, corrupt-storage fallback to seed
- `src/components/` — presentational components (props in, events out)
- `src/views/` — Dashboard, Holdings, Transactions routes

"Reset demo data" in the footer restores the seed.
