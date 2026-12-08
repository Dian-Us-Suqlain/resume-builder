/** Test helpers: render a resume to PDF in Node and read its text back with pdf.js. */
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { registerFonts } from "@/lib/pdf/fonts";
import { renderPdf } from "@/lib/pdf/render";
import type { Resume } from "@/lib/resume/schema";

registerFonts(path.resolve(__dirname, "../../public/fonts"));

export async function pdfText(
  bytes: Uint8Array,
): Promise<{ pages: number; text: string; pageTexts: string[] }> {
  const task = getDocument({ data: bytes.slice(), verbosity: 0 });
  const doc = await task.promise;
  const pageTexts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pageTexts.push(
      content.items
        .map((it) => ("str" in it ? it.str : ""))
        .join(" ")
        .replace(/\s+/g, " "),
    );
  }
  await task.destroy();
  return { pages: pageTexts.length, text: pageTexts.join(" "), pageTexts };
}

export async function render(resume: Resume, density = 0) {
  return renderPdf(resume, density);
}
