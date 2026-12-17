# CareFlow REST API

The [public health probe](https://careflow-hims-48h-7cd2.vercel.app/api/health) and the application share one origin. All paths below start with `/api`. Send JSON with `Content-Type: application/json`, the exact site `Origin` and the login session cookie on writes. The cookie is set by login. HTTP clients must keep the cookie jar. Browser requests can use same-origin fetch.

## Access

A = Admin, R = Reception, D = Doctor. D reads only assigned appointments, linked patients and consultations by that doctor. Doctor and department directory metadata support the workspace. No endpoint changes roles or password hashes.

| Methods and path | Roles | Result |
| --- | --- | --- |
| GET /health | Public | Database probe |
| POST /auth/login | Public | Set session |
| GET /auth/me | A R D | Current staff identity |
| POST /auth/logout | Any | Clear cookie |
| GET /dashboard | A R D | Scoped records and metrics |
| GET /reports | A R | Operational records for client filters |
| GET /patients, /doctors, /departments, /appointments, /consultations | A R D | Scoped collections |
| GET /wards, /rooms, /beds, /admissions, /bills, /discharges | A R | Collections |
| GET /{collection}/{id} | Same as collection | Individual scoped record |
| POST /patients, PATCH /patients/{id} | A R | Create or edit demographics |
| POST /doctors, PATCH /doctors/{id} | A | Manage doctor profile |
| POST /appointments, PATCH /appointments/{id} | A R | Book or change status |
| POST /consultations | A D | Complete an assigned visit, Admin can complete any open visit |
| POST /wards, /rooms, /beds and PATCH /{collection}/{id} | A | Facility maintenance |
| POST /admissions | A R | Allocate an available bed atomically |
| POST /bills | A R | Create the invoice with all its lines |
| POST /bills/{id}/payments | A R | Record payment, return updated bill and history |
| POST /discharges | A R | Check all stay bills and release the bed |

## Example bodies

Use actual returned identifiers. The following fictional values illustrate the shape. Monetary inputs are rupee strings with up to two decimal places. Monetary outputs are integer paise. Use ISO dates for birth dates and timestamps with a timezone offset for events. Appointment seconds must be zero.

```http
POST /api/auth/login
{"email":"admin@careflow.test","password":"CareDemo!48"}

POST /api/patients
{"fullName":"Demo Tara","phone":"9000001234","dateOfBirth":"1996-03-12","gender":"Female","address":"Demo City","emergencyContactName":"Demo Jai","emergencyContactPhone":"9000001235"}

PATCH /api/patients/{id}
{"address":"12 Sample Road"}

POST /api/doctors
{"name":"Dr. Demo","departmentId":"dep0","speciality":"General Medicine","availability":"Weekdays","consultationFee":"500","active":true}

POST /api/appointments
{"patientId":"PATIENT_ID","doctorId":"doc0","departmentId":"dep0","scheduledAt":"2026-12-18T13:30:00+05:30","reason":"Demo review"}

PATCH /api/appointments/{id}
{"status":"CHECKED_IN"}

POST /api/consultations
{"appointmentId":"VISIT_ID","symptoms":"Fictional","diagnosis":"Demo observation","notes":"Example visit","advice":"Review","prescription":[{"medicine":"Demo A","dosage":"Sample","frequency":"Demo","duration":"Example","instructions":""}]}

POST /api/wards
{"name":"Example","type":"Shared","description":"Floor 4"}

POST /api/rooms
{"wardId":"WARD_ID","roomNumber":"401","type":"Standard"}

POST /api/beds
{"roomId":"ROOM_ID","bedNumber":"401A","dailyRate":"2000","status":"AVAILABLE"}

PATCH /api/beds/{id}
{"status":"CLEANING"}

POST /api/admissions
{"patientId":"PATIENT_ID","doctorId":"doc0","departmentId":"dep0","bedId":"BED_ID","admissionAt":"2026-12-18T14:00:00+05:30","reason":"Demo observation"}

POST /api/bills
{"patientId":"PATIENT_ID","admissionId":"STAY_ID","discount":"0","tax":"0","items":[{"category":"ROOM_BED","description":"Bed charge","quantity":1,"unitPrice":"2000"},{"category":"LAB","description":"Lab sample","quantity":1,"unitPrice":"500"}]}

POST /api/bills/{id}/payments
{"amount":"1000","mode":"UPI","reference":"Demo","requestId":"2d319509-f8e6-41cb-b8a9-5316bc5443bc"}

POST /api/discharges
{"admissionId":"STAY_ID","dischargeAt":"2026-12-19T10:00:00+05:30","diagnosis":"Demo","summary":"Stay complete","advice":"Demo advice","followUp":"Review","finalStatus":"Stable"}

POST /api/auth/logout
{}
```

Use a fresh UUID per payment intent and retain it for retries. Modes are CASH, CARD, UPI and BANK_TRANSFER. Categories are CONSULTATION, ROOM_BED, PROCEDURE, LAB, PHARMACY and OTHER. Set admissionId to null for outpatient billing.

## Responses

Success returns the record directly, or a JSON array for a collection. Examples follow with unrelated fields omitted.

```http
200 GET /api/health
{"status":"ok"}

200 POST /api/auth/login
{"name":"Aditi Sharma","role":"ADMIN"}

201 POST /api/patients
{"id":"PATIENT_ID","uhid":"CF-2026-00021","fullName":"Demo Tara"}

201 POST /api/bills/{id}/payments
{"id":"BILL_ID","grandTotal":250000,"paymentStatus":"PARTIALLY_PAID","payments":[{"amount":100000,"mode":"UPI"}]}

409 POST /api/discharges
{"error":"Discharge cannot be completed until the outstanding balance is settled."}
```

Updates and reads return 200. Creation returns 201. Error bodies have an `error` string. Codes include 400 for invalid fields, 401 for invalid login or session, 403 for role or origin, 404 for unknown records, 409 for conflicts, 429 for excessive login attempts and 500 for unexpected failures.
