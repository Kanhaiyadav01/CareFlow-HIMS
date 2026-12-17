import { expect, type Page } from "@playwright/test";
export const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
export const shot = async (p: Page, name: string) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: "docs/screenshots/" + name + ".png",
    caret: "initial",
    animations: "disabled",
  });
};
export async function login(p: Page, role = "Admin") {
  await p.goto("/login", { waitUntil: "networkidle" });
  await button(p, role).click();
  await button(p, "Sign in").click();
  await expect(p.getByRole("heading", { name: "Overview" })).toBeVisible();
  await p.waitForLoadState("networkidle");
}
