import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole, type Actor } from "@/lib/auth";
import { fail } from "@/lib/errors";
import { transitions } from "@/lib/format";
import * as schema from "./validation";
import { invoice, pay, discharge } from "./finance";

async function consult(user: Actor, raw: unknown) {
  requireRole(user, "ADMIN", "DOCTOR");
  const data = schema.consultation.parse(raw);
  return db.$transaction(async (tx) => {
    const visit = await tx.appointment.findUniqueOrThrow({
      where: { id: data.appointmentId },
    });
    if (user.role === "DOCTOR" && visit.doctorId !== user.doctor?.id)
      fail("Not your appointment", 403);
    const updated = await tx.appointment.updateMany({
      where: {
        id: visit.id,
        status: { in: ["BOOKED", "CONFIRMED", "CHECKED_IN"] },
      },
      data: { status: "COMPLETED" },
    });
    if (!updated.count) fail("Appointment already closed", 409);
    return tx.consultation.create({
      data: { ...data, doctorId: visit.doctorId, patientId: visit.patientId },
    });
  });
}
const unavailable = "Bed no longer available. Choose another bed.";
async function schedule(raw: unknown, admit: boolean) {
  const data = admit
    ? schema.admission.parse(raw)
    : schema.appointment.parse(raw);
  try {
    return await db.$transaction(async (tx) => {
      const doc = await tx.doctor.findFirst({
        where: {
          id: data.doctorId,
          active: true,
          departmentId: data.departmentId,
        },
      });
      if (!doc) fail("Choose an active doctor in this department");
      if ("bedId" in data) {
        const changed = await tx.bed.updateMany({
          where: { id: data.bedId, status: "AVAILABLE" },
          data: { status: "OCCUPIED" },
        });
        if (!changed.count) fail(unavailable, 409);
        return tx.admission.create({ data });
      }
      return tx.appointment.create({ data });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      fail(
        admit
          ? "Patient already has an active admission"
          : "This doctor already has an appointment at that time.",
        409,
      );
    throw e;
  }
}
export async function mutate(
  user: Actor,
  method: string,
  path: string[],
  raw: unknown,
) {
  const [key, id, sub] = path;
  if (key === "consultations" && method === "POST" && path.length === 1)
    return consult(user, raw);
  requireRole(user, "ADMIN", "RECEPTION");
  if (
    method === "POST" &&
    path.length === 3 &&
    key === "bills" &&
    sub === "payments"
  )
    return pay(id, raw, user.id);
  const edit = method === "PATCH";
  if (path.length !== (edit ? 2 : 1)) fail("Unknown route", 404);
  const where = { id };
  if (key === "patients")
    return edit
      ? db.patient.update({ where, data: schema.patient.partial().parse(raw) })
      : db.patient.create({ data: schema.patient.parse(raw) });
  if (key === "appointments") {
    if (!edit) return schedule(raw, false);
    const { status } = z
      .object({ status: z.enum(["CONFIRMED", "CHECKED_IN", "CANCELLED"]) })
      .parse(raw);
    const from = await db.appointment.findUniqueOrThrow({ where });
    if (!transitions[from.status]?.includes(status))
      fail("Invalid appointment transition", 409);
    const changed = await db.appointment.updateMany({
      where: { id, status: from.status },
      data: { status },
    });
    if (!changed.count) fail("Appointment changed. Refresh and retry.", 409);
    return { ...from, status };
  }
  if (!edit) {
    if (key === "admissions") return schedule(raw, true);
    if (key === "bills") return invoice(raw);
    if (key === "discharges") return discharge(raw, user.id);
  }
  requireRole(user, "ADMIN");
  switch (key) {
    case "doctors":
      return edit
        ? db.doctor.update({ where, data: schema.doctor.partial().parse(raw) })
        : db.doctor.create({ data: schema.doctor.parse(raw) });
    case "wards":
      return edit
        ? db.ward.update({ where, data: schema.ward.partial().parse(raw) })
        : db.ward.create({ data: schema.ward.parse(raw) });
    case "rooms":
      return edit
        ? db.room.update({
            where,
            data: schema.room.omit({ wardId: true }).partial().parse(raw),
          })
        : db.room.create({ data: schema.room.parse(raw) });
    case "beds": {
      if (!edit) return db.bed.create({ data: schema.bed.parse(raw) });
      const data = schema.bed.omit({ roomId: true }).partial().parse(raw);
      const change = await db.bed.updateMany({
        where: {
          id,
          status: { not: "OCCUPIED" },
          admissions: { none: { status: "ACTIVE" } },
        },
        data,
      });
      if (!change.count) fail("Occupied beds cannot be edited", 409);
      return db.bed.findUniqueOrThrow({ where });
    }
    default:
      fail("Unknown route", 404);
  }
}
