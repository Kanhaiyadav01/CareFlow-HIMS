# CareFlow HIMS

Hospital operations, seamlessly connected.

[Live demo](https://careflow-hims-48h-7cd2.vercel.app) · [Health check](https://careflow-hims-48h-7cd2.vercel.app/api/health) · [API](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Walkthrough](docs/WALKTHROUGH.md)

This is a fictional hospital administration MVP for CodeShape Software Solutions’ 48-hour evaluation. **Use fictional information only. Do not use this application for clinical decisions or real patient records.** The public demo is shared. Changes persist between sessions.

![CareFlow dashboard](docs/screenshots/dashboard-1440.png)

## Reviewer access

Choose a demo role at sign-in to fill the form, then select **Sign in**. All three accounts use the evaluation-only password `CareDemo!48`.

| Role | Email | Scope |
| --- | --- | --- |
| Admin | admin@careflow.test | Full journey, doctor and facility administration |
| Reception | reception@careflow.test | Registration, scheduling, admission, billing, discharge and reports |
| Doctor | doctor@careflow.test | Dr. Neha Patel’s appointments, related patients and personal consultations |

For the quickest demonstration, use Admin. Register a fictional patient, copy the generated UHID, book an appointment and open it to complete a consultation. Admit the patient to an available bed, create an admission bill with a ₹2,000 room charge and a ₹500 lab charge, then pay ₹1,000. Initiate discharge to see the balance check. Follow the invoice link, pay ₹1,500 and complete discharge. Reopen the patient profile and check the bed board.

## What runs where

One Next.js App Router application provides the React workspace and REST handlers. Strict TypeScript, Tailwind CSS, Astryx, Lucide, Inter and Hairline provide the interface. Prisma connects to Supabase PostgreSQL. Zod validates input, bcryptjs hashes passwords and jose signs session cookies. Playwright covers the browser and HTTP APIs. Vercel hosts the frontend and backend together.

- Patient demographics, emergency contact, search, history and automatic UHIDs
- Department directory, doctor profiles, appointment transitions, notes and multiple prescriptions
- Inpatient allocation, ward and room editing, bed status and rate management
- Itemized invoices, discounts and fixed tax amounts, partial payments, printable invoices and discharge summaries
- Live dashboard and five searchable reports with relevant filters and pagination

## Local setup

Use Node.js 24, npm and an empty, dedicated PostgreSQL database. Keep all secrets out of Git. From PowerShell in the project folder, copy the example only if you do not already have a configuration.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Use the generated random string for JWT_SECRET in your local file. Do not share it. Set these four values before installation.

| Variable | Value |
| --- | --- |
| DATABASE_URL | PostgreSQL runtime URL. For Supabase transaction pooling use port 6543 and append `?pgbouncer=true`. |
| DIRECT_URL | Direct or session-pool connection on port 5432 for migrations. Both URLs must reach the same database. For ordinary local PostgreSQL use the same URL twice. |
| JWT_SECRET | Random secret of at least 32 characters |
| APP_URL | Exact browser origin with no trailing slash, normally `http://localhost:3000` |

Percent-encode special characters in connection credentials. Use a database owner for the demo so Prisma can access the RLS-enabled tables. Run migrations only on the intended evaluation database.

```powershell
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run seed
npm.cmd run dev
```

Open [localhost](http://localhost:3000). The seed runs in one transaction and skips an existing user database. It creates 3 users, 6 departments, 6 doctors, 18 patients, 3 wards, 6 rooms and 24 beds along with visits, consultations, admissions, example bills and a completed discharge. The appointment schedule uses the seed date in India. Book new visits to populate later dates.

## Verification

Start the server before running browser tests. Use a dedicated demo database. Tests create persistent fictional records, require the baseline seed, and intentionally exercise rejected operations. Run one suite at a time. On Windows stop the running server before regenerating Prisma Client, since the engine can be locked.

```powershell
npx.cmd playwright install chromium
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd test
```

Set `$env:TEST_URL` to your own deployed evaluation origin for remote tests. The journey test captures screenshots under `docs/screenshots`. Production cookies require HTTPS outside localhost.

## Vercel deployment

1. Link the intended Vercel project with `npx.cmd vercel link`. Do not link an unrelated project.
2. Add DATABASE_URL and JWT_SECRET as sensitive production variables using the Vercel dashboard. Set APP_URL to the public HTTPS origin. The migration connection stays local. The checked-in Vercel config runs Prisma generation and the Next build.
3. With local URLs pointing at the target evaluation database, run `npx.cmd prisma migrate deploy` followed by `npm.cmd run seed` once for a fresh database.
4. Run `npx.cmd vercel deploy --prod`. Verify `/api/health` without authentication and sign in as Admin on the stable production alias.
5. For the published project, the public REST prefix is [careflow-hims-48h-7cd2.vercel.app/api](https://careflow-hims-48h-7cd2.vercel.app/api/health). See the [API reference](docs/API.md) for accessible resources.

## Scope and limitations

All times use India Standard Time. Doctor availability is descriptive. Staff select whole-minute slots and the database enforces uniqueness. Itemized bills are immutable after creation. Add a separate invoice for further charges before discharge. An inpatient must have at least one bill. Only invoices linked to the admission count toward clearance. Offline beds include cleaning and maintenance.

The app reads a role-scoped snapshot, paginates locally and refreshes after writes or via the refresh control. This suits the small assignment dataset. It does not provide live synchronization, audit-grade logs, durable distributed throttling, clinical validation, real payment processing or patient-data compliance. Login throttling is per server instance. The public accounts intentionally permit broad changes to synthetic records. Disable the demo after review.

## Credits and disclosure

OpenAI Codex generated the implementation, tests and documentation. The login image is an AI-generated fictional building. The interface adapts the [Astryx templates](https://astryx.atmeta.com/templates) for Portfolio Dashboard, Login Split and Shell Side Nav. See [third-party notices](docs/NOTICES.md). Recharts plots cumulative registrations and inpatient counts for the selected period. The current day's point reflects the latest snapshot. Hallmark informed layout and design checks. The empty state uses the Hairline Stack component. Unslop guided visual review. 21st.dev MCP supplied visual references for the [dashboard shell](https://21st.dev/@isaiahbjork/components/app-dashboard-shell), [records table](https://21st.dev/@theshanelevine/components/records-table), [sign-in form](https://21st.dev/@diarmuradi/components/sign-in-3) [area chart](https://21st.dev/@paceui/components/tanstack-charts-area-default) and [dialog](https://21st.dev/@goosen-x/components/gooseui-dialog). No 21st.dev source was imported. Dependencies and versions are recorded in package-lock.json.
