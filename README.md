# NRT Doctors · WABA Billing Dashboard

A Next.js dashboard and stakeholder report for NRT Doctors' WhatsApp Business (WABA) billing.
It shows per-clinic message volume, the marketing vs utility split, month-wise billed / collected /
pending amounts, collection progress, and the prepaid + postpaid client master.

**Published report:** https://kishangupta-nrt.github.io/waba-report-web/

The app keeps its own local SQLite database so the dashboard stays fast and keeps working even when
Google Sheets is unavailable. Data can be refreshed from the "NRT Doctors WABA Billing" Google Sheet,
imported from a CSV, or reset to the bundled sample dataset.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. The database is created at `data/waba.db` and seeded automatically on
first start.

```bash
npm run build && npm start   # production build
npm run db:reset             # delete the local database (it re-seeds on next start)
```

Requires Node.js 22+ (built and tested on Node 24) because persistence uses the built-in
`node:sqlite` module — no native dependencies.

## What the dashboard shows

- **KPI cards** – total message volume, marketing, utility, collected, pending, and account counts.
- **Monthly message volume** – stacked marketing / utility / auth / service bars.
- **Billed vs collected vs pending** – revenue chart with a collection-% line.
- **Collection progress** – per-month progress against the collection target.
- **Top clients** – five-month volume by category.
- **Monthly breakdown** – usage, billing and collection per month.
- **Per-client usage** – sortable, searchable table with an expandable monthly breakdown.
- **Client master** – prepaid / postpaid / legacy accounts with status, November bill, balance,
  doctor, POC, contact, email, feedback and notes.
- **Filters** – account status, plan, month, payment state and free-text search. The current view is
  kept in the URL, so any filtered view can be shared or bookmarked. Active filters appear as chips
  with a live "showing X of Y clients · ₹ billed · ₹ pending" summary.
- **Chart tooltips** – hover (or tap on touch screens) shows every series with ₹ for money and % for
  collection rate, plus the total.
- **Shareable HTML report** – "Export HTML" downloads a single self-contained file with inline CSS,
  SVG charts and printable tables, honouring the active filters. "Preview report" opens it in a new
  tab.

Report months are the **last five complete months** (currently July–November 2026) computed by
`recentMonths(5)` in `lib/months.ts`.

## Connecting the live Google Sheet

The bundled dataset is sample data until a sync succeeds. Add credentials to `.env.local` — never
commit them.

### Option A — service account (recommended)

1. Create a Google Cloud service account and enable the Google Sheets API.
2. Share the spreadsheet with the service account email as **Viewer**.
3. Save its JSON key to `secrets/service-account.json` (git-ignored), or point to it:

```bash
GOOGLE_SERVICE_ACCOUNT_FILE=secrets/service-account.json
```

Alternatively set `GOOGLE_SERVICE_ACCOUNT_EMAIL` + `GOOGLE_PRIVATE_KEY`, or paste the whole JSON
into `GOOGLE_SERVICE_ACCOUNT_JSON`.

### Option B — public sheet + API key

```bash
GOOGLE_SHEETS_API_KEY=...
```

### Option C — published CSV

```bash
GOOGLE_SHEETS_CSV_URL=https://docs.google.com/spreadsheets/d/e/.../pub?output=csv
```

Then click **Sync from Google Sheet**. The sync:

- reads the five most recent monthly tabs (the rightmost tab wins when a month appears twice),
- parses flexible headers (`Utility Message`, `Marketing Message`, `Total Amt + GST(INR)`,
  `Payment Status`, `Bill Duration`, …),
- derives paid / pending from the payment status column: rows marked received/settled count as
  collected, everything else (including a blank status) stays pending. Bills for prepaid accounts
  are treated as collected because they are paid in advance,
- upserts by clinic + month, discards the sample usage/billing rows on the first real sync,
- records a row in `sync_runs` so the UI can show when the last sync ran and any warnings.

A tab is the billing run for its month, so the tab name decides the month. This keeps each month's
total equal to the sheet's own monthly register even when a tab contains a catch-up row such as
"Till 31 August 2026".

### CSV import

If credentials cannot be configured, export a tab as CSV and use **Import CSV**. The expected
columns are listed in the downloadable CSV template (`/api/template`):

```
Clinic Name, Month, Marketing, Utility, Authentication, Service, Billed, Paid, Pending,
Account Status, Service Type, Doctor Name, POC, Contact, Email, Feedback, Notes
```

Tabs/rows without a month column are treated as the client master.

## Published dashboard (GitHub Pages)

GitHub Pages cannot run Next.js API routes or a SQLite database, so the public site is a **static
export of the dashboard itself** — the same React components, filters, tooltips, sorting and
drill-downs, with the dataset embedded at build time.

```bash
npm run report:build      # sync the Google Sheet, rebuild data, export, publish to docs/
npm run report:static     # same, but from the local database only (no sheet sync)
npm run report:data       # refresh report-app/data/dataset.json only
npm run report:preview    # serve docs/ under /waba-report-web/ for a final check
```

`report-app/` is a small nested Next app (`output: "export"`) that imports the shared `components/`
and `lib/` code. `scripts/build-public-data.ts` writes `report-app/data/dataset.json` from the local
database **with doctor names, POC names, phone numbers, emails and notes stripped**, so the public
payload contains no contact details. `scripts/publish-static.mjs` copies the export to `docs/` and
adds `.nojekyll`.

The site is served from a project sub-path, so assets are prefixed with `/waba-report-web`
(`basePath` in `report-app/next.config.ts`). Set `NEXT_PUBLIC_BASE_PATH=""` when building for a
custom domain or a local root-path preview.

To publish:

1. Run `npm run report:build` and commit the refreshed `report-app/data/dataset.json` and `docs/`.
2. Push to `main`; `.github/workflows/static.yml` verifies the export, then deploys `docs/` to Pages.
3. The report is served from `https://<owner>.github.io/<repo>/` — for this repository,
   <https://kishangupta-nrt.github.io/waba-report-web/>.

The workflow refuses to publish if `docs/index.html` contains an email address, so contact details
cannot leak through a stale build. Re-run `npm run report:build` and commit whenever the sheet changes.
Use **Export HTML** in the local dashboard when an internal copy with contacts is needed.


## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SHEET_ID` | Spreadsheet id (defaults to the NRT sheet) |
| `NEXT_PUBLIC_SHEET_GID` | Tab id used for the "Open sheet" link |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | Path to the service-account JSON key |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_PRIVATE_KEY` | Inline service-account credentials |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full service-account JSON as one value |
| `GOOGLE_SHEETS_API_KEY` | API key for a publicly readable sheet |
| `GOOGLE_SHEETS_CSV_URL` | Published-CSV endpoint |
| `GOOGLE_PREPAID_SHEET_ID` | Separate prepaid client-master spreadsheet id (defaults to the WABA prepaid sheet) |
| `GOOGLE_PREPAID_TAB_NAME` | Prepaid client-master tab name (defaults to `WABA Prepaid Customer Sheet`) |
| `WABA_DB_PATH` | Override the SQLite file location |

## Project structure

```
app/
  layout.tsx, page.tsx          shell + server-rendered dashboard
  api/dashboard/route.ts        JSON dataset for live refresh
  api/sync/route.ts             Google Sheets sync
  api/import/route.ts           CSV upload
  api/reset/route.ts            restore sample data
  api/report/html/route.ts      standalone HTML report
  api/template/route.ts         CSV template
components/                      UI primitives, charts, tables, sync panel
lib/
  db.ts, types.ts, data.ts      SQLite schema and dataset reads
  aggregate.ts                  filtering, totals, mixes, top clients
  months.ts                     month parsing and the reporting window
  seed.ts, clients-seed.ts      deterministic sample data + client roster
  report-html.ts                self-contained report renderer
  sheets/                       Google auth, CSV fetch, parsing, matching, apply
report-app/                      static export of the dashboard (GitHub Pages)
  app/page.tsx                  embeds report-app/data/dataset.json
  data/dataset.json             sanitised, build-time snapshot (committed)
scripts/
  build-public-data.ts          DB → PII-free report-app/data/dataset.json
  publish-static.mjs            copy report-app/out → docs/ (+ .nojekyll)
  preview-static.mjs            serve docs/ under the Pages sub-path
  db-reset.mjs                  delete the local database
docs/                            published static export (GitHub Pages)
```

## Notes

- WhatsApp rate constants used for estimates: marketing ₹0.7846, utility ₹0.1152,
  authentication ₹0.1152, service ₹0.
- The app is a Node server with a filesystem database. For production, deploy to a host with a
  persistent disk (or a container); serverless platforms with ephemeral storage are not suitable
  without swapping SQLite for a hosted database.
- `data/waba.db` and `secrets/` are git-ignored.
