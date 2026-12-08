// Makes the template thumbnails in public/templates/ from the invented sample resume,
// using the app itself (so they always match the real templates).
// Usage: npm run build && npm run start -- -p 3100   (in another terminal), then: npm run thumbnails
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const TEMPLATES = ["classic", "modern", "compact", "sidebar"];

const browser = await chromium.launch();
for (const t of TEMPLATES) {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 1200 },
    deviceScaleFactor: 1,
  });
  await page.goto(`${BASE}/builder#sample`);
  await page.getByRole("tab", { name: "Design" }).click();
  await page
    .locator("label")
    .filter({ has: page.locator(`input[name=template][value=${t}]`) })
    .click();
  const pages = page.getByTestId("preview-pages");
  await page.waitForFunction(
    (tmpl) =>
      JSON.parse(localStorage.getItem("resume-builder:v1") ?? "{}")?.state?.resume?.meta?.settings
        ?.template === tmpl,
    t,
  );
  await page.waitForTimeout(400);
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="preview-pages"]')?.getAttribute("aria-busy") ===
      "false",
  );
  await pages
    .locator("canvas")
    .first()
    .screenshot({ path: `public/templates/${t}.png` });
  console.log(`public/templates/${t}.png`);
  await page.close();
}
await browser.close();
