# Design and data integrity

## Application boundary

Next.js serves the login, protected workspace pages and a catch-all REST handler. Server components resolve the session before loading any workspace data. The route handler delegates reads to records.ts and writes to operations.ts or finance.ts. The Zod schemas in validation.ts form the write contract. React and native form validation provide immediate feedback. UI permissions are repeated at the service boundary.

The workspace reads one parameterized PostgreSQL snapshot via Prisma. It uses joins by ID in the client to render the directory, patient histories, bed board, invoice view and five reports from a consistent state. The SQL never selects the User table. Doctor filtering happens in SQL. Reads and mutations use the server connection, with RLS enabled on business tables. No Supabase browser keys are required. After writes the UI reloads its snapshot. With a larger population, move search, pagination, aggregation and access scoping into separate database queries per screen.

## Identity and authorization

Passwords are bcrypt hashes with cost 12. The HTTP-only SameSite=Lax cookie contains an eight-hour signed HS256 token with issuer and staff ID. Production sets Secure. Every authenticated request verifies the JWT and re-reads the active user, role and linked doctor. Inactive or missing doctor profiles cannot use doctor access. Origin and JSON checks protect mutations. The server limits login attempts in memory per instance. Logout clears the cookie. Token revocation before expiry would require additional server state.

## Relationships and invariants

- A patient has many appointments, consultations, admissions and bills. Database sequences generate UHIDs and invoice numbers with unique constraints. Gaps after aborted transactions are expected.
- An appointment belongs to a doctor and department. Active doctor and department membership are checked together. A partial unique index covers doctor and scheduled instant except cancelled visits. Booked can become confirmed, checked in or cancelled. Confirmed can become checked in or cancelled. Checked in can be cancelled. Any open visit may be completed only by the consultation transaction. That transaction conditionally changes status and creates a unique consultation with validated JSON prescription lines.
- A ward contains rooms and a room contains beds. The service updates only an AVAILABLE bed to OCCUPIED, checks the affected row count and inserts the admission in the same transaction. Independent partial unique indexes forbid two active admissions for the same bed or patient. A failed insert rolls back occupancy. Manual bed edits exclude occupied beds and beds with active stays.
- Bills have immutable line items and separate payment records. All stored money uses integer paise. The server parses decimal strings by splitting whole and fractional digits. It multiplies quantity by unit price, sums lines, subtracts the fixed discount and adds fixed tax. Bounds are checked before inserts. Payment state follows the exact sum paid, including zero-total invoices.
- Every inpatient invoice or payment takes a row lock on its admission first. Payments then lock the invoice, re-read the balance and reject overpayment. A unique request UUID prevents replay. Outpatient payments lock only the invoice.
- Discharge locks the same admission and verifies its state, timestamps, presence of a bill and every remaining balance. With the default PostgreSQL read-committed isolation, a waiting writer sees the committed stay state before proceeding. A single transaction inserts the unique discharge, timestamps the admission, changes its state and releases the occupied bed. An invoice arriving later is rejected. There is no override.

## Deployment and operations

The runtime uses the Supabase transaction pool. Migrations use the session or direct connection. Apply the committed SQL migration before seeding. It contains partial indexes, defaults, check constraints and RLS beyond the Prisma schema. Avoid replacing migrations with schema push. No migration or seed runs on HTTP requests.

The seeded doctor is associated with a unique User. Additional doctor profiles are directory entries without login provisioning. Reports and billing use manual fictional rates. No clinical recommendations, external gateways, notification delivery or real identifiers are part of this evaluation.
