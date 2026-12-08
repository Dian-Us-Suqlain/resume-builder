import { expect, test } from "@playwright/test";
import {
  downloadPdf,
  pdfFromDownload,
  savedResume,
  seed,
  squash,
  waitForPreview,
  watchErrors,
} from "./helpers";
import { experiencedSample, juniorSample } from "../src/fixtures/samples";

test("build a resume from scratch, reload, and download a readable PDF", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/builder");
  await expect(page.getByRole("heading", { name: "Personal details" })).toBeVisible();

  await page.getByLabel("Full name").fill("Test Candidate");
  await page.getByLabel("Job title").first().fill("Data Analyst");
  await page.getByLabel("Email").fill("test.candidate@example.com");
  await page.getByLabel("Phone").fill("+44 7700 900111");
  await page.getByLabel("City").fill("Lahore");

  await page
    .getByRole("textbox", { name: /^Summary/ })
    .fill("Analyst who turns messy data into **clear** decisions.");

  await page.getByRole("button", { name: "Add a job" }).click();
  const job = page.getByTestId("entry-work").last();
  await job.getByLabel("Job title").fill("Junior Analyst");
  await job.getByLabel("Company").fill("Example Analytics");
  await job.getByLabel("Start").fill("2023-02");
  await job.getByLabel("I'm still here").check();
  await job
    .getByLabel("Achievements")
    .fill("Built a sales dashboard used by 30 managers\nCut report time from 2 days to 2 hours\n");
  await job.getByLabel("Achievements").pressSequentially("Automated data cleaning in Python");

  await page.getByRole("button", { name: "Add education" }).click();
  const edu = page.getByTestId("entry-education").last();
  await edu.getByLabel("Degree").fill("BSc");
  await edu.getByLabel("Field of study").fill("Statistics");
  await edu.getByLabel("School or university").fill("Example University");

  await page.getByRole("button", { name: "Add a section" }).click();
  await page.getByRole("button", { name: /Custom section/ }).click();
  await page.getByLabel("Section title").fill("Volunteering Projects");
  await page.getByRole("button", { name: "Done" }).click();
  await page
    .getByTestId(/section-custom:/)
    .getByLabel("Text")
    .fill("- Taught Excel to 40 students\n- Ran a charity data drive");

  await waitForPreview(page);
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Test Candidate");
  await expect(page.getByTestId(/section-custom:/).getByLabel("Text")).toHaveValue(/Taught Excel/);

  await waitForPreview(page);
  const download = await downloadPdf(page);
  expect(download.suggestedFilename()).toBe("Test-Candidate-Resume.pdf");
  const pdf = await pdfFromDownload(download);
  expect(pdf.bytes.subarray(0, 4).toString()).toBe("%PDF");
  const flat = squash(pdf.text);
  for (const s of [
    "Test Candidate",
    "test.candidate@example.com",
    "Analyst who turns messy data into clear decisions.",
    "Junior Analyst",
    "Example Analytics",
    "Feb 2023 – Present",
    "Built a sales dashboard used by 30 managers",
    "Cut report time from 2 days to 2 hours",
    "Automated data cleaning in Python",
    "BSc Statistics",
    "VOLUNTEERING PROJECTS",
    "Taught Excel to 40 students",
  ]) {
    expect(flat, s).toContain(squash(s));
  }
  expect(pdf.pages).toBe(1);
  expect(errors).toEqual([]);
});

test("fits a long resume onto one page, and can be switched off", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, experiencedSample);
  await page.goto("/builder");
  await waitForPreview(page, 1);
  await expect(
    page
      .getByTestId("fit-status")
      .filter({ visible: true })
      .or(page.getByTestId("fit-status"))
      .first(),
  ).toContainText(/Fits on 1 page at/);
  const pdf = await pdfFromDownload(await downloadPdf(page));
  expect(pdf.pages).toBe(1);

  await page.getByRole("tab", { name: "Design" }).click();
  await page.getByLabel("Fit to pages").selectOption("off");
  await waitForPreview(page, 2);
  expect(errors).toEqual([]);
});

test("every template renders in the browser", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, juniorSample);
  await page.goto("/builder");
  await waitForPreview(page);
  await page.getByRole("tab", { name: "Design" }).click();
  for (const name of ["Modern", "Compact", "Sidebar", "Classic"]) {
    await page
      .locator("label")
      .filter({ has: page.getByRole("radio", { name: new RegExp(name) }) })
      .click();
    await expect(page.getByRole("radio", { name: new RegExp(name) })).toBeChecked();
    await waitForPreview(page);
    expect((await savedResume(page)).meta.settings.template).toBe(name.toLowerCase());
  }
  await page.getByLabel("Paper").selectOption("LETTER");
  await waitForPreview(page);
  expect(errors).toEqual([]);
});

test("reorder sections with the keyboard, and undo a delete", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard reordering is a desktop interaction");
  await seed(page, juniorSample);
  await page.goto("/builder");
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");

  const before = (await savedResume(page)).meta.layout.order as string[];
  const handle = page.getByRole("button", { name: "Move Skills section", exact: true });
  await handle.focus();
  // Wait for dnd-kit's screen-reader announcement after each key, so slow machines keep up.
  // Wait for each step to register, so slower machines keep up.
  await page.keyboard.press("Space");
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByText(/item skills was moved over droppable area (?!skills\b)\w+/)).toBeAttached();
  await page.keyboard.press("Space");
  await expect
    .poll(async () => (await savedResume(page)).meta.layout.order.indexOf("skills"))
    .toBe(before.indexOf("skills") - 1);

  await page.getByRole("button", { name: "Delete Junior Developer at Brightwave Studio" }).click();
  await expect(page.getByText('Deleted "Junior Developer at Brightwave Studio"')).toBeVisible();
  expect((await savedResume(page)).work).toHaveLength(1);
  await page.getByRole("button", { name: "Undo" }).filter({ hasText: "Undo" }).click();
  expect((await savedResume(page)).work).toHaveLength(2);
});

test("a toast's Undo disappears once something else changes", async ({ page }) => {
  await seed(page, juniorSample);
  await page.goto("/builder");
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
  await page.getByRole("button", { name: "Delete Digital Volunteer at Northside Library" }).click();
  await expect(page.getByTestId("entry-work")).toHaveCount(1);
  const toast = page.getByRole("status").filter({ hasText: "Deleted" });
  await expect(toast.getByRole("button", { name: "Undo" })).toBeVisible();
  await page.getByLabel("Full name").fill("Alex Morgan-Smith");
  await expect(toast.getByRole("button", { name: "Undo" })).toHaveCount(0);
  expect((await savedResume(page)).work).toHaveLength(1);
});

test("hide a section and it disappears from the PDF", async ({ page }) => {
  await seed(page, juniorSample);
  await page.goto("/builder");
  await page.getByRole("button", { name: "Hide Projects from the resume" }).click();
  await waitForPreview(page);
  const pdf = await pdfFromDownload(await downloadPdf(page));
  expect(pdf.text).not.toContain("Bus Buddy");
});

test("export a backup file and import it again", async ({ page }) => {
  await seed(page, juniorSample);
  await page.goto("/builder");
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");

  await page.getByRole("button", { name: /More: import/ }).click();
  const [exported] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: /Export/ }).click(),
  ]);
  expect(exported.suggestedFilename()).toBe("Alex-Morgan.json");
  const path = (await exported.path())!;

  await page.getByRole("button", { name: /More: import/ }).click();
  await page.getByRole("menuitem", { name: /Start over/ }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("");

  await page.getByTestId("import-input").setInputFiles(path);
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
  const saved = await savedResume(page);
  expect(saved.work.map((w: { name: string }) => w.name)).toEqual(
    juniorSample.work.map((w) => w.name),
  );
});

test("a broken import file shows a message and changes nothing", async ({ page }) => {
  await seed(page, juniorSample);
  await page.goto("/builder");
  await page.getByTestId("import-input").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{nope"),
  });
  await expect(page.getByText(/isn't valid JSON/)).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Alex Morgan");
});
