import { expect, type Page, type Download } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export const STORAGE_KEY = "resume-builder:v1";

/** Fails the test on any console error or uncaught exception (e.g. a CSP block). */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  // Some browsers stay silent when the Content-Security-Policy blocks something; report it in all.
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSP blocked ${e.blockedURI || "inline/eval"} (${e.violatedDirective})`),
    );
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Puts a resume in localStorage before the app loads. */
export async function seed(page: Page, resume: unknown) {
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(key, value);
        sessionStorage.setItem("seeded", "1");
      }
    },
    [STORAGE_KEY, JSON.stringify({ version: 1, state: { resume } })] as const,
  );
}

export async function waitForPreview(page: Page, pages?: number) {
  const canvases = page.getByTestId("preview-pages").locator("canvas");
  if (pages) await expect(canvases).toHaveCount(pages, { timeout: 20_000 });
  else await expect(canvases.first()).toBeAttached({ timeout: 20_000 });
  await expect(page.getByTestId("preview-pages")).toHaveAttribute("aria-busy", "false", {
    timeout: 20_000,
  });
}

export async function downloadPdf(page: Page): Promise<Download> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download PDF" }).filter({ visible: true }).first().click(),
  ]);
  return download;
}

export async function pdfFromDownload(
  download: Download,
): Promise<{ pages: number; text: string; bytes: Buffer }> {
  const bytes = await readFile((await download.path())!);
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  const doc = await task.promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    parts.push(c.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  const pages = doc.numPages;
  await task.destroy();
  return { pages, text: parts.join(" ").replace(/\s+/g, " "), bytes };
}

export const squash = (s: string) => s.replace(/\s+/g, "");

export async function savedResume(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "null")?.state?.resume,
    STORAGE_KEY,
  );
}
