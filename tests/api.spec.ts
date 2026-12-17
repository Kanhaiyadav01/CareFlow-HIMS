import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { RecordsData } from "../src/services/records";
const origin = process.env.TEST_URL || "http://localhost:3000";
const post = (r: APIRequestContext, key: string, data: unknown) =>
  r.post("/api/" + key, { data, headers: { origin } });
async function login(r: APIRequestContext, role: string) {
  const response = await post(r, "auth/login", {
    email: role + "@careflow.test",
    password: "CareDemo!48",
  });
  expect(response.status()).toBe(200);
}
test("credentials, validation, origin and staff boundaries", async ({
  request: r,
}) => {
  expect((await r.get("/api/dashboard")).status()).toBe(401);
  expect(
    (
      await post(r, "auth/login", {
        email: "admin@careflow.test",
        password: "wrong",
      })
    ).status(),
  ).toBe(401);
  await login(r, "reception");
  expect(
    (
      await r.post("/api/patients", {
        headers: { origin: "https://example.org" },
        data: {},
      })
    ).status(),
  ).toBe(403);
  expect((await post(r, "doctors", {})).status()).toBe(403);
  expect((await post(r, "beds", {})).status()).toBe(403);
  expect((await post(r, "consultations", {})).status()).toBe(403);
  expect((await post(r, "patients", { role: "ADMIN" })).status()).toBe(400);
  await login(r, "doctor");
  expect((await r.get("/api/bills")).status()).toBe(403);
  expect((await post(r, "admissions", {})).status()).toBe(403);
  const data: RecordsData = await r.get("/api/dashboard").then((x) => x.json());
  expect(data.appointments.length).toBeGreaterThan(0);
  expect(data.appointments.every((a) => a.doctorId === "doc0")).toBeTruthy();
  expect(data.bills).toEqual([]);
  expect(
    (
      await post(r, "consultations", {
        appointmentId: "visit2",
        symptoms: "demo",
        diagnosis: "demo",
        notes: "demo",
        advice: "demo",
        prescription: [],
      })
    ).status(),
  ).toBe(403);
});
test("concurrent booking, allocation, payment and discharge", async ({
  request: r,
}) => {
  await login(r, "admin");
  const data: RecordsData = await r.get("/api/dashboard").then((x) => x.json());
  const bedId = data.beds.filter((a) => a.status === "AVAILABLE").at(-1)!.id;
  const pair = async (key: string, a: unknown, b = a) =>
    Promise.all([post(r, key, a), post(r, key, b)]);
  const statuses = (results: Awaited<ReturnType<typeof pair>>) =>
    results.map((r) => r.status()).sort();
  const assignment = {
    patientId: "pat16",
    departmentId: "dep0",
    doctorId: "doc0",
    reason: "Concurrency test",
  };
  const appointment = {
    ...assignment,
    scheduledAt: new Date(
      2000000000000 + Math.floor(Math.random() * 5000000) * 60000 - 20000,
    ).toISOString(),
  };
  const booked = await pair("appointments", appointment);
  expect(statuses(booked)).toEqual([201, 409]);
  const cancel = async (id: string) =>
    expect(
      (
        await r.patch("/api/appointments/" + id, {
          headers: { origin },
          data: { status: "CANCELLED" },
        })
      ).status(),
    ).toBe(200);
  await cancel((await booked.find((x) => x.ok())!.json()).id);
  const reused = await post(r, "appointments", appointment);
  expect(reused.status()).toBe(201);
  await cancel((await reused.json()).id);
  const stay = { ...assignment, bedId, admissionAt: new Date().toISOString() };
  const admissions = await pair("admissions", stay, {
    ...stay,
    patientId: "pat17",
  });
  expect(statuses(admissions)).toEqual([201, 409]);
  const { id: admissionId, patientId } = await admissions
    .find((x) => x.ok())!
    .json();
  expect(
    (
      await post(r, "admissions", {
        ...stay,
        patientId,
        bedId: data.beds.filter((a) => a.status === "AVAILABLE").at(-2)!.id,
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await r.patch("/api/beds/" + bedId, {
        headers: { origin },
        data: { status: "AVAILABLE" },
      })
    ).status(),
  ).toBe(409);
  const invoice = {
    patientId,
    admissionId,
    tax: "0.01",
    discount: "0.10",
    items: [
      { category: "LAB", description: "Demo", quantity: 3, unitPrice: "5.03" },
    ],
  };
  const bill = await post(r, "bills", invoice).then((x) => x.json());
  expect(bill.grandTotal).toBe(1500);
  const path = "bills/" + bill.id + "/payments";
  const pay = { amount: "5", mode: "CASH", requestId: randomUUID() };
  expect(statuses(await pair(path, pay))).toEqual([201, 409]);
  expect(
    (
      await post(r, path, { ...pay, amount: "11", requestId: randomUUID() })
    ).status(),
  ).toBe(409);
  const release = () =>
    post(r, "discharges", {
      admissionId,
      summary: "Demo",
      diagnosis: "Demo",
      advice: "Demo",
      followUp: "Demo",
      finalStatus: "Stable",
      dischargeAt: new Date().toISOString(),
    });
  expect((await release()).status()).toBe(409);
  const [payment, attempt] = await Promise.all([
    post(r, path, { ...pay, amount: "10", requestId: randomUUID() }),
    release(),
  ]);
  expect(payment.status()).toBe(201);
  expect([201, 409]).toContain(attempt.status());
  if (!attempt.ok()) expect((await release()).status()).toBe(201);
  expect((await release()).status()).toBe(409);
  expect((await post(r, "bills", invoice)).status()).toBe(409);
  const bed = await r.get("/api/beds/" + bedId).then((x) => x.json());
  expect(bed.status).toBe("AVAILABLE");
});
