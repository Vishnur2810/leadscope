# LeadScope — BASIXERA TECH

Business Lead Discovery & Enquiry Intelligence Platform for **BASIXERA TECH** (Website Development, UI/UX Design, Software Development, and AI Solutions).

## Key Features

- **100% Live PostgreSQL Analytics:** Every KPI card, Recharts visualization, filter result, duplicate warning, and CSV/PDF export is computed dynamically from PostgreSQL via Prisma.
- **Role-Based Access Control (JWT + Express Middleware):**
  - `RESEARCHER`: Create leads, import CSVs (always forced to `UNVERIFIED`), edit own unverified leads, add structured research notes, update `New` / `Researching` stages, and export reports.
  - `REVIEWER`: Verify or flag leads (`VERIFIED`, `NEEDS_CORRECTION`, `PENDING_REVIEW`), move leads across all 7 pipeline stages, and archive/restore leads.
  - `ADMIN`: Full access including user role management and service category administration.
- **Duplicate Detection Engine:** Checks normalized business names (lowercase, punctuation & legal suffix stripped), normalized root domains, Dice/Levenshtein similarity (`>= 0.78`), and substring matches across **both active and archived** leads, requiring explicit confirmation before saving duplicates.
- **Source Tracking & Verification Integrity:** Every manual or CSV-imported lead retains `sourceName`, `sourceUrl` (`http(s)://`), and `researchDate`, starts as `UNVERIFIED`, and logs every action to `LeadActivityLog`.
- **7-Stage Pipeline & Structured Notes:** Tracks `New`, `Researching`, `Reviewed`, `Contacted`, `Follow-up Required`, `Converted`, and `Not Relevant`, paired with separated `suitabilityReason` and `verificationNeeded` research notes.
- **Selective Reports & Exports:** Filter or check specific leads, preview summary metrics, and download RFC 4180 **CSV** or **PDFKit** executive summary reports.

## Review Workflow

1. A researcher adds a lead (it starts **Unverified**) and clicks **Submit for review** when the research is complete.
2. A reviewer opens the lead, follows the source link shown beside the decision buttons, and either **marks it verified** or **flags an issue**. A flag requires a written reason.
3. A flagged lead shows the reason and the reviewer's name at the top of the page. The researcher fixes the details and submits it again.
4. After each decision the reviewer gets a **Review next lead** link, so the queue can be worked through without returning to the list.

The dashboard's "Needs review" figure, its review table and the Leads page's "Needs review" filter all use the same query (unverified, pending review or needing correction).

## Interface Design

The client uses a small design system defined once in `client/tailwind.config.js` and `client/src/index.css`, so every page shares the same tokens and components.

- **Typeface:** IBM Plex Sans, with tabular numbers so counts and dates line up. Five text sizes (12, 13, 14, 16, 24 px).
- **Colour:** navy sidebar (`#0F1B2D`), light neutral canvas, white panels, and one teal accent (`#0B6E69`) for primary actions. Stage colours appear only in the dashboard pipeline bar, the lead stage stepper and as a small dot beside each stage name, so tables stay calm. All text passes WCAG AA contrast.
- **Signature:** every lead's source is written the same way everywhere (`SourceCite`): an arrow, the source name and the research date, linking to the source.
- **Shared components:** `PageHeader` and `LogoMark` (`components/Layout.tsx`), `Dialog` and `FieldGroup` (`components/Dialog.tsx`), and `.panel`, `.btn-*`, `.input` and `.table` classes.
- **Dashboard:** KPI strip, pipeline distribution bar (click a stage to filter leads), leads-by-service-need chart (Recharts), recent research activity and a "Needs review" table, all calculated from PostgreSQL.
- **Safety:** forms ask before discarding typed work (Escape, ×, or a click outside), a row selection clears when filters change, and Leads filters carry over to Reports through "Export these".
- **Accessibility and phones:** labelled fields, visible keyboard focus, dialogs that keep Tab inside and return focus, `prefers-reduced-motion` respected, lead cards and a collapsible filter panel on phones, no sideways scrolling down to 375 px.

## Ethical & Privacy Boundaries

- Stores **only publicly listed business contact channels** (`info@` email, public business phone, official contact page URL, public company social URL).
- Contains **zero** private personal information (no personal emails, private mobile numbers, home addresses, or individual profiles).
- Includes **no** bulk email, SMS, or automated outreach tooling, and **no** scraping behind logins or paywalls.
- Seeded demo records carry `isSampleData: true` and render a visible **Sample Data** badge in the UI.

## Architecture Decisions

1. **JWT + Server-Side RBAC:** Express `authenticate` middleware verifies the JWT and checks `user.isActive` in PostgreSQL on every request, while `requireRole(...)` and route-level ownership checks enforce permissions regardless of client UI state.
2. **Name & Domain Normalization:** `normalizeBusinessName` strips punctuation and corporate suffixes (`inc`, `llc`, `ltd`, `pvt`, `corp`, `co`, etc.), and `normalizeDomain` extracts the canonical host without protocol, `www.`, path, or query string.
3. **Soft Archiving:** Leads are soft-archived (`isArchived: true`, `archivedAt`) instead of hard-deleted so historical research, audit logs, and duplicate detection remain intact.

## Monorepo Structure

```text
leadscope/
  client/          React + TypeScript + Vite + Tailwind CSS + Recharts
  server/          Node.js + Express + TypeScript + Prisma + Zod + PDFKit + Vitest
  render.yaml      Render Web Service blueprint
  README.md
```

## Database Schema Overview

- `User` (`id`, `name`, `email`, `passwordHash`, `role`, `isActive`)
- `ServiceCategory` (`id`, `name`, `description`)
- `Lead` (core business details, normalized duplicate keys, non-PII public channels, source attribution, verification audit, 7-stage status, archive & sample flags)
- `LeadServiceNeed` (composite unique `(leadId, serviceCategoryId)`)
- `ResearchNote` (`suitabilityReason`, `verificationNeeded`, author & timestamps)
- `LeadActivityLog` (immutable audit trail powering Recent Research Activity)

## API Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API + PostgreSQL health check |
| `POST` | `/api/auth/login` | Public | Authenticate and issue JWT |
| `POST` | `/api/auth/register` | Admin | Create a new user account |
| `GET` | `/api/auth/me` | Authenticated | Current user profile |
| `GET/PATCH` | `/api/users`, `/api/users/:id` | Admin | List users and manage roles/status (admins cannot demote or deactivate themselves) |
| `GET/POST/PATCH/DELETE` | `/api/categories` | Auth / Admin | Read or manage service categories |
| `GET` | `/api/leads` | Authenticated | Multi-facet search, filters & pagination |
| `POST` | `/api/leads/check-duplicates` | Authenticated | Live duplicate check (active + archived) |
| `POST` | `/api/leads/import` | Authenticated | Safe CSV import (`CSV_IMPORT` + `UNVERIFIED`) |
| `GET/POST/PATCH` | `/api/leads/:id` | Auth / RBAC | Inspect, create, or update leads |
| `PATCH` | `/api/leads/:id/verify` | Reviewer / Admin | Verify a lead, send it to review, or flag it (a flag requires a `comment` explaining what to correct) |
| `POST` | `/api/leads/:id/submit-review` | Auth / RBAC | Submit an unverified or flagged lead for review (researchers: own leads only) |
| `PATCH` | `/api/leads/:id/archive` | Auth / RBAC | Soft-archive or restore a lead |
| `POST` | `/api/leads/:id/notes` | Authenticated | Add structured research note |
| `GET` | `/api/dashboard` | Authenticated | Live KPIs, charts & recent activity |
| `POST` | `/api/reports/preview` | Authenticated | Preview selected subset metrics |
| `POST` | `/api/reports/export/csv` | Authenticated | Download RFC 4180 CSV report |
| `POST` | `/api/reports/export/pdf` | Authenticated | Download structured PDF report |

## Local Setup

### 1. Backend (`server/`)

```bash
cd server
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in server/.env
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

### 2. Frontend (`client/`)

```bash
cd client
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:4000
npm install
npm run dev
```

### 3. Automated Tests

```bash
cd server
npm run typecheck
npm run build
npm test
```

## Demo Login Credentials

Password for all seeded demo accounts: `LeadScope2026!`

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| `RESEARCHER` | `researcher@basixeratech.demo` | Create leads, import CSVs, add notes, update `New`/`Researching` |
| `REVIEWER` | `reviewer@basixeratech.demo` | Verify/flag leads, all 7 pipeline stages, archive/restore |
| `ADMIN` | `admin@basixeratech.demo` | Full access + user roles & service category management |

## Deployment (Vercel + Render + PostgreSQL)

1. **PostgreSQL:** Provision a managed PostgreSQL database (Render Postgres or Neon) and copy its `DATABASE_URL` (`?sslmode=require`).
2. **Render (Backend):**
   - Root Directory: `server`
   - Build Command: `npm ci --include=dev && npx prisma generate && npm run build`
   - Start Command: `npx prisma migrate deploy && npm start`
   - Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `NODE_ENV=production`, `PORT=4000`, `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`
   - Run `npx prisma db seed` once in Render Shell (or locally against the remote `DATABASE_URL`) to load demo users and categories.
3. **Vercel (Frontend):**
   - Root Directory: `client`
   - Framework Preset: `Vite`
   - Environment Variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
