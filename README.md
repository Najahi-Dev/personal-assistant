# Personal Assistant

A full-stack personal web app combining study/work tracking, personal finance management, and an AI finance coach — built with Next.js, Supabase, and OpenAI.

## Features

### Study & Work Tracking

- **Project Management** — Create projects with milestones and a Kanban task board (To Do / In Progress / Done)
- **Assignment Tracker** — Semester-wise assignments with modules, deadlines, status/priority filters, and grade tracking
- **Skill Logger** — Daily skill practice log with streak calendar, weekly minutes chart, and skill breakdown

### Personal Finance

- **Transaction Management** — Full CRUD with search, filters, pagination, and category tagging
- **Budget Tracking** — Monthly budgets per category with spend vs. limit progress bars
- **Recurring Payments** — Track subscriptions and bills with weekly/monthly/yearly frequencies
- **Analytics Dashboard** — Cash flow line chart, expense category pie chart, and period comparisons
- **CSV Import/Export** — Bulk import from CSV and export all transactions

### AI Finance Coach

- **Intelligent Analysis** — Powered by OpenAI gpt-4o-mini with structured JSON responses
- **Actionable Suggestions** — "Find cuts", "Budget plan", "Why higher this week?" quick actions
- **Explainability** — View the spending drivers behind each suggestion
- **Privacy Mode** — Toggle to only share aggregate stats (no transaction details) with the AI

### Other

- **Authentication** — Email/password auth with Supabase, including signup and password reset
- **Dark Mode** — Full light/dark theme toggle
- **Responsive** — Mobile-friendly sidebar navigation
- **Row Level Security** — All database tables secured with Supabase RLS policies

## Tech Stack

| Layer      | Technology                      |
| ---------- | ------------------------------- |
| Framework  | Next.js 16 (App Router)         |
| Language   | TypeScript                      |
| Styling    | Tailwind CSS v4                 |
| Components | shadcn/ui (Radix primitives)    |
| Database   | Supabase (PostgreSQL)           |
| Auth       | Supabase Auth (SSR)             |
| AI         | OpenAI gpt-4o-mini              |
| Charts     | Recharts                        |
| State      | TanStack Query (React Query v5) |
| Forms      | react-hook-form + Zod v4        |
| CSV        | PapaParse                       |
| Testing    | Vitest + Testing Library        |

## Getting Started

### Prerequisites

- Node.js 18+
- [pnpm](https://pnpm.io/) (package manager)
- A [Supabase](https://supabase.com/) project
- An [OpenAI API key](https://platform.openai.com/api-keys) (for AI coach)

### 1. Clone and Install

```bash
git clone <repo-url>
cd personal-assistant
pnpm install
```

### 2. Environment Variables

Copy the example and fill in your values:

```bash
cp .env.local.example .env.local
```

Required variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-...
```

### 3. Database Setup

Run the migration against your Supabase project:

```bash
# Using Supabase CLI
supabase db push

# Or manually: copy the contents of supabase/migrations/00001_initial_schema.sql
# and run it in the Supabase SQL Editor
```

This creates all tables, enums, indexes, RLS policies, and seeds default categories.

### 4. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to the login page.

### 5. Run Tests

```bash
pnpm vitest run
```

## Project Structure

```
src/
├── app/
│   ├── (authenticated)/       # Protected pages (wrapped in AppShell)
│   │   ├── dashboard/         # Overview dashboard
│   │   ├── project/           # Project management + Kanban
│   │   ├── assignments/       # Semester assignments
│   │   ├── skills/            # Skill logging + charts
│   │   ├── finance/           # Transactions, budgets, recurring, analytics
│   │   ├── assistant/         # AI finance coach chat UI
│   │   └── settings/          # Profile, categories, privacy, data
│   ├── auth/                  # Login, signup, reset-password
│   └── api/                   # API route handlers
│       ├── projects/          # Projects CRUD
│       ├── milestones/        # Milestones CRUD
│       ├── tasks/             # Tasks CRUD
│       ├── assignments/       # Assignments CRUD
│       ├── skills/            # Skill logs CRUD
│       ├── finance/           # Transactions, budgets, recurring, CSV
│       ├── categories/        # Categories CRUD
│       ├── profile/           # Profile GET/PUT/DELETE
│       └── assistant/         # AI analyze endpoint
├── components/
│   ├── ui/                    # shadcn/ui primitives
│   ├── app-shell.tsx          # Main layout with sidebar
│   └── providers.tsx          # Client providers
├── hooks/
│   └── use-api.ts             # React Query hooks for all entities
├── lib/
│   ├── supabase/              # Supabase client setup (server, client, admin)
│   ├── types.ts               # TypeScript interfaces
│   ├── validations.ts         # Zod schemas
│   ├── utils.ts               # Utility functions
│   ├── api-helpers.ts         # API route helpers
│   └── finance-stats.ts       # Finance statistics engine
└── middleware.ts               # Auth middleware
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub/GitLab
2. Import project in [Vercel](https://vercel.com/)
3. Add environment variables in Vercel project settings
4. Deploy

### Supabase

1. Push database migrations: `supabase db push`
2. Ensure RLS is enabled (it is by default from the migration)
3. Configure Auth redirect URLs in Supabase Dashboard → Authentication → URL Configuration

## Security

- All database tables use Row Level Security (RLS) — users can only access their own data
- Server-side auth validation on every API route
- Zod validation on all API inputs
- No raw SQL — all queries use Supabase client methods (parameterized)
- AI requests respect the privacy mode toggle
- CSRF protection via Supabase SSR cookie-based auth
- Service role key is never exposed to the client
