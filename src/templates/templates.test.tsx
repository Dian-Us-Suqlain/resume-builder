import { describe, expect, it } from "vitest";
import { pdfText, render } from "@/test/pdf";
import { countPages } from "@/lib/pdf/render";
import { SAMPLES } from "@/fixtures/samples";
import { TEMPLATES, type Resume, type TemplateId } from "@/lib/resume/schema";

const withTemplate = (
  r: Resume,
  template: TemplateId,
  extra: Partial<Resume["meta"]["settings"]> = {},
): Resume => ({
  ...r,
  meta: { ...r.meta, settings: { ...r.meta.settings, template, ...extra } },
});
const squash = (s: string) => s.replace(/\s+/g, "");

describe.each(TEMPLATES)("template %s", (template) => {
  it.each(Object.entries(SAMPLES))(
    "renders the %s sample as readable text in the right order",
    async (_, sample) => {
      const bytes = await render(withTemplate(sample, template));
      const { pages, text } = await pdfText(bytes);
      expect(countPages(bytes)).toBe(pages);
      const flat = squash(text);

      // Name and contact details are real text.
      expect(flat).toContain(squash(sample.basics.name));
      expect(flat).toContain(squash(sample.basics.email));

      // Every bullet the candidate wrote is in the PDF (nothing lost or turned into shapes).
      for (const w of sample.work) for (const h of w.highlights) expect(flat).toContain(squash(h));

      // Main-column headings appear in the candidate's order.
      const headings = {
        summary: "Summary",
        work: "Experience",
        education: "Education",
        projects: "Projects",
        awards: "Awards",
      } as const;
      const lower = text.toLowerCase();
      let from = 0;
      for (const k of sample.meta.layout.order.filter(
        (k): k is keyof typeof headings => k in headings,
      )) {
        const at = lower.indexOf(headings[k].toLowerCase(), from);
        expect(at, `heading "${headings[k]}" after position ${from}`).toBeGreaterThanOrEqual(0);
        from = at + 1;
      }
    },
  );
});

describe("pdf details", () => {
  it("uses A4 by default and Letter when chosen", async () => {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const size = async (r: Resume) => {
      const doc = await getDocument({ data: (await render(r)).slice(), verbosity: 0 }).promise;
      const [, , w, h] = (await doc.getPage(1)).view;
      return [Math.round(w), Math.round(h)];
    };
    expect(await size(SAMPLES.junior)).toEqual([595, 842]);
    expect(await size(withTemplate(SAMPLES.junior, "classic", { paper: "LETTER" }))).toEqual([
      612, 792,
    ]);
  });

  it("keeps accented and Polish letters", async () => {
    const { text } = await pdfText(await render(SAMPLES.custom));
    expect(text).toContain("Łukasz");
  });

  it("renders bold/italic custom text and links", async () => {
    const { text } = await pdfText(await render(SAMPLES.custom));
    expect(squash(text)).toContain(
      squash("Designing for tired people, Example Design Conference 2024"),
    );
    expect(squash(text)).toContain("www.example.com/jordan");
  });

  it("skips hidden and empty sections", async () => {
    const r: Resume = {
      ...SAMPLES.junior,
      meta: {
        ...SAMPLES.junior.meta,
        layout: { ...SAMPLES.junior.meta.layout, hidden: ["projects"] },
      },
    };
    const { text } = await pdfText(await render(r));
    expect(text).not.toContain("Bus Buddy");
    const empty = await pdfText(await render({ ...SAMPLES.junior, projects: [] }));
    expect(empty.text.toUpperCase()).not.toContain("PROJECTS");
  });

  it("only makes web and mail links clickable", async () => {
    const r: Resume = {
      ...SAMPLES.junior,
      basics: {
        ...SAMPLES.junior.basics,
        url: "javascript:alert(1)",
        profiles: [
          { id: "p", network: "Site", username: "", url: "example.com/me" },
          { id: "q", network: "Dev", username: "", url: "example.dev:8080/me" },
        ],
      },
    };
    const raw = new TextDecoder("latin1").decode(await render(r));
    expect(raw).not.toMatch(/javascript:/);
    expect(raw).toContain("https://example.com/me");
    expect(raw).toContain("https://example.dev:8080/me");
  });

  it("renders an empty resume without crashing", async () => {
    const { normalizeResume } = await import("@/lib/resume/schema");
    for (const t of TEMPLATES) {
      const { text, pages } = await pdfText(await render(withTemplate(normalizeResume({}), t)));
      expect(pages).toBe(1);
      expect(text).toContain("Your Name");
    }
  });
});
