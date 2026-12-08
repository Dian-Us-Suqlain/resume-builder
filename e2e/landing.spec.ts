import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { seed, watchErrors } from "./helpers";
import { juniorSample } from "../src/fixtures/samples";

test("landing page leads into the builder", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "A polished resume in minutes",
  );
  await page.getByRole("link", { name: /Start building/ }).click();
  await expect(page).toHaveURL(/\/builder$/);
  await expect(page.getByLabel("Full name")).toHaveValue("");
  expect(errors).toEqual([]);
});

test("'Try with a sample' opens the builder with an example", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try with a sample" }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
  await expect(page).toHaveURL(/\/builder$/);
});

test("returning visitors see 'Continue'", async ({ page }) => {
  await seed(page, juniorSample);
  await page.goto("/");
  await page.getByRole("link", { name: "Continue your resume" }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
});

test("privacy page is reachable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).first().click();
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
});

test("security headers are set", async ({ page }) => {
  const res = await page.goto("/");
  const h = res!.headers();
  expect(h["content-security-policy"]).toContain("default-src 'self'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
});

for (const path of ["/", "/builder", "/privacy"]) {
  test(`no serious accessibility problems on ${path}`, async ({ page }) => {
    await seed(page, juniorSample);
    await page.goto(path);
    if (path === "/builder") await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
  });
}
