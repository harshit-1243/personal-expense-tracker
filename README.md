# Smart Personal Expense Tracker

A full-stack expense tracker that imports CSV transactions, uses Claude to categorize them, learns from your corrections, and detects spending anomalies.

## Features

- **CSV import** — Chase, Bank of America, Capital One, or generic CSV
- **LLM categorization** — Claude categorizes transactions with confidence scores
- **Learning rules** — Your recategorizations become rules for future imports
- **Anomaly detection** — Flags high spend, new merchants, and unusual patterns
- **Dashboards** — Spending by category, trends, budgets, top merchants, cash flow
- **Transaction management** — Edit category, split transactions, bulk recategorize, export CSV
- **Dark mode** — Toggle in the header
- **Supabase** — Hosted Postgres + Supabase Auth

## Prerequisites

- **Node.js 20+**
- **Anthropic API key** — [Get one at console.anthropic.com](https://console.anthropic.com/)

## Local setup (without Docker)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment**
   - Copy `.env.example` to `.env`
   - Set `DATABASE_URL` to the **Supabase pooled** Postgres URL (PgBouncer, often port `6543`)
   - Set `DIRECT_URL` to the **Supabase direct** Postgres URL (port `5432`)
   - Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase **Project Settings → API**
   - Set `ANTHROPIC_API_KEY` from [console.anthropic.com](https://console.anthropic.com/)

3. **Database**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init_supabase
   npx prisma db seed
   ```

4. **Run**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Seeding demo data

- `npx prisma db seed` seeds **default categories** (global, `userId = null`).
- After you **sign up / sign in**, seed sample transactions for your user:
  - `POST /api/seed-demo` (you can trigger this from a REST client while logged in, or add a button later)

## CSV format guide

- **Chase:** Headers must include `Transaction Date`, `Description`, `Amount`.
- **Bank of America:** Headers must include `Date`, `Payee`, `Amount`.
- **Capital One:** Headers must include `Transaction Date`, `Description`, and `Debit` / `Credit` columns.
- **Generic:** Any CSV with columns that can be mapped to date, merchant/description, and amount. Use the column mapper on the Import page to confirm or change mapping.

## Keyboard shortcuts (Transactions page)

- **j** — Next row
- **k** — Previous row
- **c** — Category picker on focused row (when implemented with focus)
- **Space** — Approve focused row (when implemented)

## Tech stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts
- **Backend:** Next.js API routes
- **Database:** Supabase Postgres + Prisma
- **Auth:** Supabase Auth (email/password)
- **LLM:** Anthropic Claude (`claude-sonnet-4-6`)

## License

MIT
