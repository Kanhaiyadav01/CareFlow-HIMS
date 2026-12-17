import "dotenv/config";
import { PrismaClient, Role, Visit } from "@prisma/client";
import { hash } from "bcryptjs";
import { day } from "../src/lib/format";
import { randomUUID } from "node:crypto";
const db = new PrismaClient();
async function seed() {
  if (await db.user.count()) {
    console.log("Existing users detected. Skipping seed.");
    return;
  }
  const passwordHash = await hash("CareDemo!48", 12);
  const names = [
    "Aarav Mehta",
    "Kavya Nair",
    "Vihaan Rao",
    "Sara Khan",
    "Anaya Sen",
    "Dev Shah",
    "Meera Kapoor",
    "Kabir Joshi",
    "Isha Verma",
    "Arjun Das",
    "Nisha Iyer",
    "Rehan Bose",
    "Diya Menon",
    "Aditya Singh",
    "Tara Kumar",
    "Om Malhotra",
    "Neil Roy",
    "Maya Rao",
  ];
  const departments = [
    "General Medicine",
    "Cardiology",
    "Orthopaedics",
    "Neurology",
    "Paediatrics",
    "Dermatology",
  ];
  const at = (hour: number, days = 0) =>
    new Date(
      +new Date(day() + "T00:00:00+05:30") + 3600000 * (hour + 24 * days),
    );
  await db.$transaction(
    async (tx) => {
      await tx.user.createMany({
        data: [Role.ADMIN, Role.RECEPTION, Role.DOCTOR].map((role, i) => ({
          id: role,
          name: ["Aditi Sharma", "Riya Kapoor", "Dr. Neha Patel"][i],
          email: role.toLowerCase() + "@careflow.test",
          role,
          passwordHash,
        })),
      });
      await tx.department.createMany({
        data: departments.map((name, i) => ({
          name,
          id: "dep" + i,
          description: name + " services",
        })),
      });
      await tx.doctor.createMany({
        data: [
          "Neha Patel",
          "Vikram Rao",
          "Aryan Gupta",
          "Zoya Mir",
          "Rohan Sen",
          "Priya Jain",
        ].map((name, i) => ({
          name: "Dr. " + name,
          id: "doc" + i,
          userId: i ? null : "DOCTOR",
          departmentId: "dep" + i,
          speciality: departments[i],
          availability: "Mon–Sat, 9 AM to 6 PM",
          consultationFee: 50000 + i * 10000,
        })),
      });
      await tx.patient.createMany({
        data: names.map((fullName, i) => ({
          fullName,
          id: "pat" + i,
          phone: "90000000" + (10 + i),
          address: 20 + i + " Sample Road, Demo City",
          dateOfBirth: new Date(1980 + i, 4, 12, 12),
          gender: i % 2 ? "Female" : "Male",
          emergencyContactName: names[(i + 1) % names.length],
          emergencyContactPhone: "80000000" + (10 + i),
          createdAt: at(9, -20 + i),
        })),
      });
      await tx.ward.createMany({
        data: ["General", "Private", "Intensive care"].map((name, i) => ({
          name,
          id: "w" + i,
          type: ["Shared", "Private", "ICU"][i],
          description: "Floor " + (i + 1),
        })),
      });
      await tx.room.createMany({
        data: Array.from({ length: 6 }, (_, i) => ({
          id: "r" + i,
          wardId: "w" + Math.floor(i / 2),
          roomNumber: String(101 + Math.floor(i / 2) * 100 + (i % 2)),
          type: "Standard",
        })),
      });
      await tx.bed.createMany({
        data: Array.from({ length: 24 }, (_, i) => ({
          id: "b" + i,
          roomId: "r" + Math.floor(i / 4),
          bedNumber: "B" + String(i + 1).padStart(2, "0"),
          dailyRate: 200000 + Math.floor(i / 8) * 100000,
          status:
            i % 2 === 0
              ? "OCCUPIED"
              : i === 23
                ? "CLEANING"
                : i === 21
                  ? "MAINTENANCE"
                  : "AVAILABLE",
        })),
      });
      const statuses: Visit[] = [
        "COMPLETED",
        "COMPLETED",
        "CHECKED_IN",
        "CONFIRMED",
        "BOOKED",
        "BOOKED",
        "CONFIRMED",
        "BOOKED",
        "BOOKED",
        "BOOKED",
        "COMPLETED",
        "COMPLETED",
        "COMPLETED",
      ];
      const relation = (i: number) => ({
        patientId: "pat" + i,
        doctorId: "doc" + (i % 6),
        departmentId: "dep" + (i % 6),
      });
      await tx.appointment.createMany({
        data: statuses.map((status, i) => ({
          ...relation(i),
          id: "visit" + i,
          status,
          scheduledAt: at(i < 10 ? 9 + i * 0.5 : 10, i >= 10 ? -7 : 0),
          reason: ["Routine checkup", "Follow-up", "Joint discomfort"][i % 3],
        })),
      });
      await tx.consultation.createMany({
        data: [0, 1, 10, 11, 12].map((i) => ({
          appointmentId: "visit" + i,
          patientId: "pat" + i,
          doctorId: "doc" + (i % 6),
          symptoms: "Fictional case",
          notes: "Demo visit",
          diagnosis: "Observation",
          advice: "Follow-up visit",
          prescription: [],
        })),
      });
      await tx.admission.createMany({
        data: statuses.map((_, i) => ({
          ...relation(i),
          id: "stay" + i,
          admissionAt: at(11, i === 12 ? -6 : -2),
          bedId: i === 12 ? "b1" : "b" + i * 2,
          reason: "Observation",
          status: i === 12 ? "DISCHARGED" : "ACTIVE",
          dischargedAt: i === 12 ? at(16, -5) : null,
        })),
      });
      for (const i of [0, 1, 2, 3, 4, 12]) {
        const amount = i === 12 ? 200000 : i % 2 ? 100000 : 0;
        await tx.bill.create({
          data: {
            patientId: "pat" + i,
            admissionId: "stay" + i,
            subtotal: 200000,
            tax: 0,
            discount: 0,
            grandTotal: 200000,
            paymentStatus:
              i === 12 ? "PAID" : amount ? "PARTIALLY_PAID" : "UNPAID",
            items: {
              create: {
                description: "Bed charge",
                category: "ROOM_BED",
                unitPrice: 200000,
                quantity: 1,
                total: 200000,
              },
            },
            createdAt: at(12, i === 12 ? -5 : -1),
            payments: amount
              ? {
                  create: {
                    amount,
                    mode: "UPI",
                    requestId: randomUUID(),
                    recordedBy: "ADMIN",
                    paidAt: at(13, i === 12 ? -5 : -1),
                  },
                }
              : undefined,
          },
        });
      }
      await tx.discharge.create({
        data: {
          admissionId: "stay12",
          diagnosis: "Observation",
          summary: "Demo stay completed",
          advice: "Return for review",
          followUp: "Demo appointment",
          finalStatus: "Stable",
          createdBy: "ADMIN",
          dischargeAt: at(16, -5),
        },
      });
    },
    { timeout: 60000 },
  );
  console.log("Seeded fictional patients, wards, visits, bills and staff.");
}
seed()
  .catch((e) => {
    console.error(e.code ?? e.name);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
