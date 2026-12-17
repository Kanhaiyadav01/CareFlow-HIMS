import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { balance, blocked } from "@/lib/format";
import { fail } from "@/lib/errors";
import * as schema from "./validation";

// All inpatient ledger changes acquire this lock first. Never lock a bill before its stay.
async function lockStay(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Admission" WHERE id=${id} FOR UPDATE`;
  const stay = await tx.admission.findUniqueOrThrow({ where: { id } });
  if (stay.status !== "ACTIVE") fail("Admission already discharged", 409);
  return stay;
}
export async function invoice(raw: unknown) {
  const { items, patientId, admissionId, discount, tax } =
    schema.bill.parse(raw);
  const lines = items.map((item) => ({
    ...item,
    total: item.quantity * item.unitPrice,
  }));
  const subtotal = lines.reduce((sum, item) => sum + item.total, 0);
  const grandTotal = subtotal - discount + tax;
  if (discount > subtotal || subtotal > 999999999 || grandTotal > 999999999)
    fail("Check the discount or invoice amount");
  return db.$transaction(async (tx) => {
    if (
      admissionId &&
      (await lockStay(tx, admissionId)).patientId !== patientId
    )
      fail("Admission does not match this patient");
    return tx.bill.create({
      data: {
        patientId,
        admissionId,
        items: { create: lines },
        subtotal,
        grandTotal,
        discount,
        tax,
        paymentStatus: grandTotal ? "UNPAID" : "PAID",
      },
      include: { items: true },
    });
  });
}
export async function pay(id: string, raw: unknown, recordedBy: string) {
  const data = schema.payment.parse(raw);
  return db.$transaction(async (tx) => {
    const { admissionId } = await tx.bill.findUniqueOrThrow({ where: { id } });
    if (admissionId) await lockStay(tx, admissionId);
    await tx.$queryRaw`SELECT id FROM "Bill" WHERE id=${id} FOR UPDATE`;
    const bill = await tx.bill.findUniqueOrThrow({
      where: { id },
      include: { payments: true },
    });
    const due = balance(bill);
    if (due < data.amount) fail("Payment exceeds the outstanding balance", 409);
    return tx.bill.update({
      where: { id },
      data: {
        paymentStatus: due === data.amount ? "PAID" : "PARTIALLY_PAID",
        payments: { create: { ...data, recordedBy } },
      },
      include: { payments: true },
    });
  });
}
export async function discharge(raw: unknown, createdBy: string) {
  const data = schema.discharge.parse(raw);
  return db.$transaction(async (tx) => {
    const stay = await lockStay(tx, data.admissionId);
    if (data.dischargeAt < stay.admissionAt)
      fail("Discharge must follow admission");
    const bills = await tx.bill.findMany({
      where: { admissionId: stay.id },
      include: { payments: true },
    });
    if (!bills.length) fail("Create a final bill before discharge", 409);
    if (bills.some((b) => balance(b) > 0)) fail(blocked, 409);
    const record = await tx.discharge.create({ data: { ...data, createdBy } });
    await tx.admission.update({
      where: { id: stay.id },
      data: { status: "DISCHARGED", dischargedAt: data.dischargeAt },
    });
    await tx.bed.update({
      where: { id: stay.bedId, status: "OCCUPIED" },
      data: { status: "AVAILABLE" },
    });
    return record;
  });
}
