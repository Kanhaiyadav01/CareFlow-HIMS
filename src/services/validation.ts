import { z } from "zod";
import { day, paise } from "@/lib/format";
export const text = z.string().trim().min(1).max(1000);
export const short = text.max(100);
const phone = z
  .string()
  .trim()
  .regex(/^\+?\d{7,15}$/, "Enter 7 to 15 digits");
export const amount = z
  .string()
  .regex(/^\d{1,7}(\.\d{1,2})?$/, "Use up to 7 digits and two decimal places")
  .transform(paise);
export const moment = z.iso
  .datetime({ offset: true })
  .transform((s) => new Date(s));
export const patient = z.object({
  fullName: short.min(2),
  dateOfBirth: z.iso
    .date()
    .refine((s) => s <= day() && s >= "1900-01-01", "Invalid birth date")
    .transform((s) => new Date(s)),
  gender: z.enum(["Female", "Male", "Other"]),
  phone,
  address: text,
  emergencyContactName: short,
  emergencyContactPhone: phone,
});
export const doctor = z.object({
  name: short,
  departmentId: short,
  speciality: short,
  availability: short,
  consultationFee: amount,
  active: z.boolean(),
});
export const assignment = z.object({
  patientId: short,
  departmentId: short,
  doctorId: short,
  reason: text,
});
export const appointment = assignment.extend({
  scheduledAt: moment.refine(
    (d) => d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0,
    "Choose a whole minute",
  ),
});
export const admission = assignment.extend({
  admissionAt: moment,
  bedId: short,
});
export const consultation = z.object({
  appointmentId: short,
  symptoms: text,
  diagnosis: text,
  notes: text,
  advice: text,
  prescription: z
    .array(
      z.object({
        medicine: short,
        dosage: short,
        frequency: short,
        duration: short,
        instructions: z.string().trim().max(500),
      }),
    )
    .max(30),
});
export const ward = z.object({ name: short, type: short, description: text });
export const room = z.object({ wardId: short, roomNumber: short, type: short });
export const bed = z.object({
  roomId: short,
  bedNumber: short,
  dailyRate: amount,
  status: z.enum(["AVAILABLE", "CLEANING", "MAINTENANCE"]),
});
export const bill = z.object({
  patientId: short,
  admissionId: short.nullish(),
  discount: amount,
  tax: amount,
  items: z
    .array(
      z.object({
        category: z.enum([
          "CONSULTATION",
          "ROOM_BED",
          "PROCEDURE",
          "LAB",
          "PHARMACY",
          "OTHER",
        ]),
        description: text,
        quantity: z.number().int().min(1).max(1000),
        unitPrice: amount.refine((n) => n > 0),
      }),
    )
    .min(1)
    .max(50),
});
export const payment = z.object({
  amount: amount.refine((n) => n > 0),
  mode: z.enum(["CASH", "CARD", "UPI", "BANK_TRANSFER"]),
  requestId: z.uuid(),
  reference: z.string().trim().max(100).optional(),
});
export const discharge = z.object({
  admissionId: short,
  dischargeAt: moment,
  diagnosis: text,
  summary: text,
  advice: text,
  followUp: text,
  finalStatus: short,
});
