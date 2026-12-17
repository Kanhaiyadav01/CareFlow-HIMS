import type {
  Patient,
  Appointment,
  Consultation,
  Admission,
  Department,
  Doctor,
  Ward,
  Room,
  Bed,
  Bill,
  BillItem,
  Payment,
  Discharge,
} from "@prisma/client";
import { Prisma } from "@prisma/client";
import type { Actor } from "@/lib/auth";
import { db } from "@/lib/db";
import { fail } from "@/lib/errors";
import { balance, day } from "@/lib/format";
type Wire<T> = T extends Date
  ? string
  : T extends object
    ? { [K in keyof T]: Wire<T[K]> }
    : T;
export type RecordsData = Wire<{
  patients: Patient[];
  appointments: Appointment[];
  consultations: Consultation[];
  admissions: Admission[];
  departments: Department[];
  doctors: Doctor[];
  wards: Ward[];
  rooms: Room[];
  beds: Bed[];
  bills: (Bill & { items: BillItem[]; payments: Payment[] })[];
  discharges: Discharge[];
}>;
// One consistent PostgreSQL snapshot and one round trip. Never include the user table.
export async function records(user: Actor) {
  const doctor =
    user.role === "DOCTOR"
      ? (user.doctor?.id ?? fail("Missing doctor", 403))
      : null;
  const visitFilter = doctor
    ? Prisma.sql`WHERE "doctorId"=${doctor}`
    : Prisma.empty;
  const patientFilter = doctor
    ? Prisma.sql`WHERE id IN (SELECT "patientId" FROM "Appointment" ${visitFilter})`
    : Prisma.empty;
  const shared = doctor ? Prisma.sql`WHERE false` : Prisma.empty;
  const [row] = await db.$queryRaw<{ data: RecordsData }[]>`
 SELECT json_build_object(
 'patients',ARRAY(SELECT to_jsonb(p)||jsonb_build_object('createdAt',p."createdAt" AT TIME ZONE 'UTC') FROM "Patient" p ${patientFilter} ORDER BY "createdAt" DESC),
 'doctors',ARRAY(SELECT d FROM "Doctor" d ORDER BY name),
 'departments',ARRAY(SELECT d FROM "Department" d ORDER BY name),
 'appointments',ARRAY(SELECT a FROM "Appointment" a ${visitFilter} ORDER BY "scheduledAt" DESC),
 'consultations',ARRAY(SELECT to_jsonb(c)||jsonb_build_object('createdAt',c."createdAt" AT TIME ZONE 'UTC') FROM "Consultation" c ${visitFilter} ORDER BY "createdAt" DESC),
 'wards',ARRAY(SELECT w FROM "Ward" w ${shared} ORDER BY name),
 'rooms',ARRAY(SELECT r FROM "Room" r ${shared} ORDER BY "roomNumber"),
 'beds',ARRAY(SELECT b FROM "Bed" b ${shared} ORDER BY "bedNumber"),
 'admissions',ARRAY(SELECT a FROM "Admission" a ${shared} ORDER BY "admissionAt" DESC),
 'bills',ARRAY(SELECT to_jsonb(b)||jsonb_build_object(
 'createdAt',b."createdAt" AT TIME ZONE 'UTC','items',ARRAY(SELECT i FROM "BillItem" i WHERE i."billId"=b.id ORDER BY id),
 'payments',ARRAY(SELECT to_jsonb(p)||jsonb_build_object('paidAt',p."paidAt" AT TIME ZONE 'UTC') FROM "Payment" p WHERE p."billId"=b.id ORDER BY "paidAt"))
 FROM "Bill" b ${shared} ORDER BY "createdAt" DESC),
 'discharges',ARRAY(SELECT d FROM "Discharge" d ${shared} ORDER BY "dischargeAt" DESC)
 ) AS data`;
  return row.data;
}
export async function read(user: Actor, path: string[]) {
  const [key, id] = path;
  if (path.length > 2) fail("Unknown route", 404);
  if (
    user.role === "DOCTOR" &&
    ![
      "dashboard",
      "patients",
      "appointments",
      "consultations",
      "departments",
      "doctors",
    ].includes(key)
  )
    fail("Access denied", 403);
  const data = await records(user);
  if (key === "dashboard" || key === "reports")
    return {
      ...data,
      metrics: {
        patients: data.patients.length,
        today: data.appointments.filter(
          (a) => day(a.scheduledAt) === day() && a.status !== "CANCELLED",
        ).length,
        active: data.admissions.filter((a) => a.status === "ACTIVE").length,
        occupied: data.beds.filter((b) => b.status === "OCCUPIED").length,
        available: data.beds.filter((b) => b.status === "AVAILABLE").length,
        dues: data.bills.reduce((s, b) => s + balance(b), 0),
      },
    };
  if (!Object.hasOwn(data, key)) fail("Unknown route", 404);
  const rows = data[key as keyof RecordsData];
  return id
    ? (rows.find((r) => r.id === id) ?? fail("Record not found", 404))
    : rows;
}
