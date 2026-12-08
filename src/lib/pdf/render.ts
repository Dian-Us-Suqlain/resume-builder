/** Renders a resume to PDF bytes. Runs in the browser (and in Node for tests). */
import { createElement } from "react";
import { pdf } from "@react-pdf/renderer";
import { ResumeDocument } from "@/templates";
import type { Resume } from "@/lib/resume/schema";

export async function renderPdf(resume: Resume, density = 0): Promise<Uint8Array> {
  const instance = pdf(createElement(ResumeDocument, { resume, density }) as never);
  const blob = await instance.toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Page count straight from the PDF bytes (react-pdf writes one "/Type /Page" object per page),
 * much cheaper than parsing the document. Checked against pdf.js in the tests.
 */
export function countPages(bytes: Uint8Array): number {
  const text = new TextDecoder("latin1").decode(bytes);
  return (text.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}
