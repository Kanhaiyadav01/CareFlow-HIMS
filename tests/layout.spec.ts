import { test, expect } from "@playwright/test";
import { button, login, shot } from "./helpers";
test("responsive layouts", async ({ page: p }) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 250));
  });
  await p.goto("/login");
  await shot(p, "login");
  await p.setViewportSize({ width: 375, height: 812 });
  await shot(p, "login-mobile");
  await p.setViewportSize({ width: 1440, height: 900 });
  await login(p);
  await button(p, "Collapse sidebar").click();
  await button(p, "Expand sidebar").click();
  const period = p.getByLabel("Activity period");
  await period.selectOption("7");
  await expect(period).toHaveValue("7");
  await period.selectOption("14");
  await button(p, "Patients").click();
  await shot(p, "registry");
  await button(p, "Overview").click();
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [1920, 1080],
    [768, 1024],
    [375, 812],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await expect
      .poll(() =>
        p
          .locator(".plot")
          .evaluate((el) =>
            Math.abs(
              el.clientWidth - (el.querySelector("svg")?.clientWidth ?? 0),
            ),
          ),
      )
      .toBeLessThan(3);
    await shot(p, "dashboard-" + width);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width < 620) {
      const overlap = await p.locator(".records tr").evaluateAll((rows) =>
        rows.some((row) => {
          const status = row.querySelector(".status")?.getBoundingClientRect();
          const action = row.querySelector("button")?.getBoundingClientRect();
          return status && action && status.right > action.left;
        }),
      );
      expect(overlap).toBe(false);
    }
  }
  await button(p, "Open menu").click();
  await button(p, "Patients").click();
  await button(p, "Register patient").click();
  await shot(p, "registration-mobile");
  await p.locator("dialog button.primary").click();
  await expect(p.locator("dialog input:invalid").first()).toBeVisible();
  expect(errors).toEqual([]);
});
test("150% display scaling and role navigation", async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
  });
  await login(p, "Reception");
  await button(p, "Doctors").click();
  await expect(button(p, "Add doctor")).toHaveCount(0);
  await button(p, "Wards & beds").click();
  await expect(button(p, "Add bed")).toHaveCount(0);
  await button(p, "Sign out").click();
  await expect(p).toHaveURL(/login/);
  await login(p, "Doctor");
  await expect(button(p, "Billing")).toHaveCount(0);
  await button(p, "Appointments").click();
  await expect(p.locator("tbody")).toContainText("Dr. Neha Patel");
  await expect(p.locator("tbody")).not.toContainText("Dr. Vikram Rao");
  await p.close();
});
