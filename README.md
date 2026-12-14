# Jim Fort

Jim Fort is a gym operations app for running a fitness business from one place. It keeps the owner, manager, PT, and member workflows in one system so the team can handle facilities, memberships, subscriptions, requests, schedules, payments, vouchers, feedback, and profiles without jumping between tools.

## Websites

Both Vercel projects use this repository and deploy from `main`.

| Website | Vercel project | Root directory |
| --- | --- | --- |
| [Gym app](https://jim-fort-app.vercel.app/) | `jim-fort` | Repository root |
| [Landing page](https://jim-fort.vercel.app/) | `jim-fort-marketing` | `landing-page` |

Edit [the landing page](landing-page/public/index.html), its [styles](landing-page/public/style.css) and [tour](landing-page/public/tour.js) directly. The [sample workspace](landing-page/demo.tsx) imports app components and uses fictional data. Keep access to files outside the marketing root enabled in Vercel so it can build from the shared source.

The landing page server builds the demo on startup. Refresh the browser after editing HTML, CSS or tour.js. Run `npm run build:landing` again after editing the demo or shared app components.

## What The App Does

- Owners manage facilities, rooms, equipment, memberships, vouchers, staff, revenue, and feedback.
- Managers handle member creation, subscriptions, facility requests, staff directory tasks, and day-to-day operational follow-up.
- Personal trainers review their request queue, member assignments, and session schedules.
- Members view subscriptions, payments, trainers, schedules, sessions, and feedback.

## Core Areas

- Facility management for rooms and equipment
- Membership and subscription workflows
- PT request and session scheduling
- Member payments and voucher tracking
- Feedback and profile management

## Tech Stack

- Next.js 16 App Router with Turbopack
- React 19 and TypeScript
- Supabase Auth, Postgres, and SSR clients
- Tailwind CSS 4 and shadcn/ui components
- Sonner toasts and lucide-react icons

## Getting Started

Install dependencies:

```bash
npm install
```

Create `.env.local` with the Supabase project values:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

`SUPABASE_SERVICE_ROLE_KEY` must stay server-only. It is used by backend server actions for privileged operations such as account cleanup, subscription updates, and owner-managed deletes.

Start both development servers from the repository root.

```bash
npm run dev
```

Open [the app](http://localhost:3000) or [the landing page](http://localhost:4173). Press Ctrl+C once to stop both servers.

## Scripts

```bash
npm run dev           # Start both sites
npm run dev:app       # Start only the Next.js app
npm run dev:landing   # Start only the landing page
npm run build:landing # Regenerate demo.js and demo.css
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript checks
npm run build      # Create a production build
npm run start      # Start the production server after build
```

## Project Layout

- `app/(auth)` contains auth routes.
- `app/(main)` contains protected app routes and server actions.
- `components/screens` contains role-specific page experiences.
- `components/ui` contains shadcn/ui primitives.
- `lib/auth` centralizes authenticated user and role context.
- `lib/features` contains shared feature data helpers and domain utilities.
- `lib/supabase` contains browser, server, admin, and proxy middleware clients.

## Roles

Route access is defined in `lib/routes.ts` for four roles:

- `owner`: full gym management, revenue, facilities, memberships, vouchers, staff, feedback, and members.
- `manager`: managed facility workflows for members, subscriptions, requests, vouchers, staff directory, and feedback.
- `pt`: PT requests, assigned members, schedules, and session workflows.
- `member`: memberships, subscriptions, schedules, trainers, payments, feedback, and profile workflows.

## Supabase Notes

The app is currently wired to a Supabase project through environment variables. The migrations in `supabase/migrations` assume the existing Jim Fort database schema is already installed. A fresh database needs a baseline schema before it can run these migrations.

Apply the PT schedule notifications and make-up sessions migrations to the app's database before deploying the feature. They enable member cancellation, Supabase Realtime notifications, and trainer booking of make-up sessions after the final session. For a local Supabase instance with the baseline schema, run `supabase migration up --local`.

Useful Supabase CLI commands:

```bash
supabase --version
supabase migration list --linked
supabase db query --linked "select now();"
```

## Before Pushing Changes

Run the same checks used for the current main branch:

```bash
npm run lint
npm run typecheck
npm run build
```
