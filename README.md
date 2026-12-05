# UNDERNET

**An investigative intelligence platform that connects evidence, sources, people, events and findings to help investigators uncover relationships, understand complex cases and build evidence-based conclusions.**

Investigators usually keep documents, evidence, notes and connections in separate tools. UNDERNET puts them in one structured, collaborative and traceable workspace, and keeps a clear line between what is **established** and what is only **suspected**.

---

## Features

| Area | What it does |
| --- | --- |
| **Investigations** | Create cases within an organization, set an objective, assign team members and roles, and follow progress from an overview with a live "case health" strip. |
| **Evidence** | Evidence records with versioned file uploads, an inspector panel, archiving and links to their source. |
| **Sources** | Record where information came from so provenance stays attached to the evidence built on it. |
| **Timeline** | Events in chronological order, each citing its evidence. Approximate dates are flagged. |
| **Connections** | Map people, organizations, locations and events. Links with evidence attached are drawn solid, suspected links dashed. A path finder returns the shortest chain between two entities (computed in the browser from the graph). |
| **Collaboration** | *Think Tank* discussions and a review workflow (pending, approved, rejected) on evidence, reports and timeline events. |
| **Reports** | Structured reports built from the case, plus a printable case file. |
| **Audit & case file** | Activity log, case replay, duplicate detection and citation resolution. |
| **Search** | `Ctrl/Cmd + K` command bar searches across evidence, events, entities, reports, sources and discussions. |
| **Gaps** | Counts of links without evidence, events without evidence, unused or unreviewed evidence and evidence with no file. |

### A note on AI assistance

The case brief on the Overview tab is currently **rule-based**: it turns the case's own counts and gaps into a short summary and calls no language model. `backend/src/config/llm.js` is an empty placeholder and the `ai_analyses`, `ai_findings` and `ai_finding_citations` tables are in place for a future model integration. Whatever an AI produces should stay labelled as assistance, never recorded as a verified finding.

---

## Tech stack

**Frontend** — React 18, Vite 5, React Router 6, TanStack Query 5, plain CSS design system (`src/styles/global.css`).

**Backend** — Node.js, Express 5, PostgreSQL (`pg`), cookie sessions (`express-session` + `connect-pg-simple`), `bcrypt`, `multer`, `express-rate-limit`, Supabase Storage for evidence files.

---

## Project structure

```
UNDERNET/
├── backend/
│   ├── db/
│   │   ├── migrate.js            # runs SQL files in order, tracks them in schema_migrations
│   │   └── migrations/           # 001 … 018
│   ├── scripts/                  # seed-demo.js, smoke-test.js, reset-test-password.js
│   └── src/
│       ├── config/               # env, db, session, storage, llm
│       ├── middleware/           # auth, org role, investigation access, validation, upload, rate limit
│       └── modules/              # one folder per domain: routes → controller → service → repository
│           ├── auth, users, organizations, investigations, investigationMembers
│           ├── sources, evidence, timeline, connections
│           ├── reports, reviews, thinktank
│           └── insights, forensics, audit
└── frontend/
    └── src/
        ├── api/                  # fetch client
        ├── auth/                 # session context
        ├── components/           # AppShell, CommandBar, CaseHealth, ThreadGraph, tabs/
        ├── pages/                # Landing, Auth, Organizations, Organization, Investigation
        └── styles/               # global.css (app), landing.css
```

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- A PostgreSQL database (a Supabase project works)
- A Supabase project with a **private storage bucket named `evidence`**

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env  (then fill in the values below)
npm run migrate
npm run dev               # http://localhost:3000
```

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `3000`) |
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Long random string used to sign session cookies |
| `NODE_ENV` | `development` or `production` |
| `FRONTEND_ORIGIN` | Allowed browser origin, `http://localhost:5173` in development |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Supabase service/secret key (server only, never ship to the browser) |

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so the session cookie stays same-origin.

### 3. Demo data (optional)

With the backend running and an account created in the app:

```bash
cd backend
TEST_EMAIL=you@example.com TEST_PASSWORD=your-password node scripts/seed-demo.js
```

PowerShell: `$env:TEST_EMAIL="you@example.com"; $env:TEST_PASSWORD="your-password"; node scripts/seed-demo.js`

The seed data is entirely fictional.

### 4. Automated API check

With the backend running, from `backend/` (PowerShell):

```powershell
$env:TEST_EMAIL="you@example.com"; $env:TEST_PASSWORD="your-password"; npm run smoke
```

`npm run smoke` runs about 100 end-to-end checks against the real API (auth, permissions, evidence upload and integrity check, timeline, connections, reports, reviews, search). It creates its own organization, investigation and throwaway users, so it adds a little test data each run. Login and signup are rate limited to 10 attempts per 15 minutes, so restart the backend if you run it several times in a row.

---

## Suggested 3-minute demo

1. Log in and open the demo case. The **Overview** shows the case-health strip and the list of gaps.
2. **Evidence:** open an item, upload a file, then press **Verify integrity**. It re-hashes the stored file and shows **UNCHANGED SINCE UPLOAD**.
3. Replace that file in Supabase Storage and verify again. It now shows **TAMPERED**.
4. **Connections:** solid lines have evidence attached, dashed lines are suspected. Try the path finder.
5. Press `Ctrl/Cmd + K` and search across the whole case.
6. Request a **review** on an item and approve it as the reviewer.
7. Open the case file and print it.

## Access model

- **Organization roles:** `owner`, `admin`, `member`
- **Investigation roles:** `lead`, `investigator`, `reviewer`, `viewer`

The frontend hides controls a user cannot use, but every permission is enforced by the backend (`requireAuth` and `requireInvestigationAccess`, plus role checks inside the services). Mutating actions are written to the audit log.

---

## API overview

Base path: `/api/v1`. Health check: `GET /health`.

| Group | Endpoints |
| --- | --- |
| Auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Users | `GET/PATCH /users/profile` |
| Organizations | `/organizations`, `/organizations/:id`, `/organizations/:id/members`, `/organizations/:orgId/stats` |
| Investigations | `/organizations/:orgId/investigations`, `/investigations/:id` |
| Case data | `/investigations/:id/` `sources`, `evidence` (+ `versions`, `files`, `archive`), `timeline`, `entities`, `relationships`, `graph`, `reports`, `reviews`, `discussions`, `members` |
| Insights | `/activity`, `/search?q=`, `/gaps`, `/reviews/mine` |
| Forensics | `/replay`, `/duplicates`, `/casefile`, `/citations/resolve` |

---

## Security notes

- Passwords are hashed with bcrypt; sessions are stored in PostgreSQL.
- Auth endpoints are rate limited; uploads are validated by type and size.
- **Never commit `backend/.env`.** It holds database and storage credentials. Keep it out of version control and out of any zip you share; only `.env.example` belongs in the repo, with placeholder values.
- Use a unique `SESSION_SECRET` in every environment.

---

## Known limitations

- **No language model.** The case brief is rule-based and `config/llm.js` is empty. Nothing is presented as AI-verified.
- **No malware scanning.** Uploads are checked by type, size and file signature, and `scan_status` stays `pending`.
- **No invitations, password reset or email verification.** Members are added by email if they already have an account and belong to the organization.
- **Database SSL** is set to `rejectUnauthorized: false` for convenience. Use proper certificate validation when deploying.
- **Tests:** coverage is the API smoke test only. There are no unit or browser tests.
- The first version targets desktop browsers; mobile layouts have had only light testing.

## Roadmap

- Connect a language model behind `config/llm.js` with citations back to evidence chunks
- Richer verification states for individual findings
- Export of reports to PDF and Word
- Automated test suite beyond the smoke test

---

## License

Choose a license before publishing (for example MIT) and add it here.