import { test, expect, type Page } from "@playwright/test";
import { button, login, shot } from "./helpers";
const field = (p: Page, k: string) => p.locator('dialog [name="' + k + '"]');
const fill = async (p: Page, values: Record<string, string>) => {
  for (const [k, v] of Object.entries(values)) await field(p, k).fill(v);
};
async function submit(p: Page, confirm = false) {
  const primary = p.locator("dialog button.primary");
  await primary.click();
  if (confirm) {
    await expect(primary).toHaveText(/^Confirm /);
    await primary.click();
  }
}
const close = async (p: Page) =>
  p.locator("dialog header button[aria-label=Close]").click();
const choose = async (p: Page, k: string, index = 1) =>
  field(p, k).selectOption({ index });
async function prepare(p: Page, patient: string) {
  await p.locator(".heading").getByText("Admit patient").click();
  await field(p, "patientId").selectOption(patient);
  for (const k of ["departmentId", "doctorId", "wardId", "roomId", "bedId"])
    await choose(p, k);
  await fill(p, { reason: "Fictional observation" });
}
test("complete fictional patient journey", async ({ page: p, context }) => {
  const stamp = Date.now().toString().slice(-6);
  const name = "Demo Mira " + stamp;
  p.on("pageerror", (e) => console.error(e.message.slice(0, 160)));
  await login(p);
  await button(p, "Register patient").click();
  await fill(p, {
    fullName: name,
    dateOfBirth: "1995-07-12",
    phone: "9000112233",
    address: "1 Demo Lane",
    emergencyContactName: "Demo Ash",
    emergencyContactPhone: "9000112234",
  });
  await choose(p, "gender");
  await submit(p);
  const modal = p.locator("dialog");
  const uhid = modal.locator("h2 small");
  await expect(uhid).toHaveText(/^CF-\d{4}-\d{5,}$/);
  const code = (await uhid.innerText()).trim();
  await shot(p, "patient");
  await close(p);
  await button(p, "Patients").click();
  const search = async () => {
    await p.getByLabel("Search records").fill(code);
    await p.locator("tbody tr").filter({ hasText: name }).click();
  };
  await search();
  const booking = async () => {
    await modal.getByText("Book appointment").click();
    await choose(p, "departmentId");
    await choose(p, "doctorId");
    await fill(p, {
      date:
        "203" +
        stamp[0] +
        "-05-" +
        String(1 + Number(stamp[1])).padStart(2, "0"),
      time:
        stamp[2].padStart(2, "0") +
        ":" +
        String(Number(stamp.slice(-2)) % 60).padStart(2, "0"),
      reason: "Demo review",
    });
    await submit(p);
  };
  await booking();
  await expect(modal.getByText("Booked")).toBeVisible();
  await shot(p, "appointment");
  await close(p);
  await button(p, "Appointments").click();
  await p.getByLabel("Search records").fill(code);
  await expect(p.locator("tbody tr")).toHaveCount(1);
  await button(p, "Patients").click();
  await search();
  await booking();
  await expect(modal.getByRole("alert")).toContainText(
    "already has an appointment",
  );
  await close(p);
  await button(p, "Appointments").click();
  await search();
  await button(p, "Start consultation").click();
  await button(p, "Add medicine").click();
  await fill(p, {
    symptoms: "Fictional symptoms",
    diagnosis: "Demo observation",
    notes: "Sample notes",
    advice: "Review",
    medicine1: "Demo A",
    dosage1: "Sample",
    frequency1: "Demo",
    duration1: "Example",
  });
  await shot(p, "consultation");
  await submit(p, true);
  await expect(modal.getByText("Completed")).toBeVisible();
  await close(p);
  await button(p, "Admissions").click();
  const other = await context.newPage();
  await other.goto("/admissions", { waitUntil: "networkidle" });
  await p.locator(".heading").getByText("Admit patient").click();
  const id = await field(p, "patientId")
    .locator("option")
    .filter({ hasText: name })
    .getAttribute("value");
  await close(p);
  await prepare(p, id!);
  const bed = await field(p, "bedId").inputValue();
  await prepare(other, "pat15");
  expect(await field(other, "bedId").inputValue()).toBe(bed);
  await submit(p, true);
  await expect(modal.getByText("Occupied")).toBeVisible();
  await shot(p, "admission");
  await submit(other, true);
  await expect(other.locator("dialog [role=alert]")).toContainText(
    "Bed no longer available",
  );
  await other.close();
  await button(p, "Create bill").click();
  await button(p, "Add charge").click();
  await field(p, "category1").selectOption("LAB");
  await fill(p, {
    unitPrice0: "2000",
    description1: "Lab sample",
    unitPrice1: "500",
  });
  await expect(modal.getByText("Grand total ₹2,500")).toBeVisible();
  await submit(p, true);
  await expect(modal.getByText("Unpaid")).toBeVisible();
  await button(p, "Record payment").click();
  await field(p, "amount").fill("1000");
  await submit(p, true);
  await expect(modal.getByText("Partially paid")).toBeVisible();
  await expect(modal.getByText("₹1,500")).toBeVisible();
  await shot(p, "invoice");
  await button(p, "Initiate discharge").click();
  await expect(modal.getByRole("alert")).toContainText(
    "Discharge cannot be completed",
  );
  await shot(p, "blocked");
  await modal.getByText(/View bill/).click();
  await button(p, "Record payment").click();
  await expect(field(p, "amount")).toHaveValue("1500");
  await submit(p, true);
  await expect(modal.locator(".status")).toHaveText("Paid");
  await button(p, "Initiate discharge").click();
  await fill(p, {
    diagnosis: "Demo case",
    summary: "Fictional stay complete",
    advice: "Demo advice",
    followUp: "Review",
    finalStatus: "Stable",
  });
  await submit(p, true);
  await expect(modal.locator(".status.DISCHARGED")).toBeVisible();
  await shot(p, "discharge");
  await close(p);
  await button(p, "Wards & beds").click();
  const number = await p.request.get("/api/beds/" + bed).then((r) => r.json());
  expect(number.status).toBe("AVAILABLE");
  await expect(
    p.locator(".bed").filter({ hasText: number.bedNumber }),
  ).toContainText("Available");
  await button(p, "Patients").click();
  await p.reload({ waitUntil: "networkidle" });
  await search();
  for (const tab of [
    "Appointments",
    "Consultations",
    "Admissions",
    "Billing",
    "Discharges",
  ]) {
    await modal.getByText(tab, { exact: true }).click();
    await expect(modal.locator("tbody")).toContainText(name);
  }
  await close(p);
  await button(p, "Sign out").click();
  await expect(p).toHaveURL(/login/);
  await p.goto("/patients");
  await expect(p).toHaveURL(/login/);
  expect((await p.request.get("/api/patients")).status()).toBe(401);
});
