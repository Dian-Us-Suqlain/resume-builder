import { describe, expect, it } from "vitest";
import { downloadName, exportResume, importResume } from "./io";
import { customSample, experiencedSample } from "@/fixtures/samples";
import type { Resume } from "./schema";

/** Compare ignoring generated ids of list items. */
function withoutItemIds(r: Resume) {
  return JSON.parse(
    JSON.stringify(r, (k, v) =>
      k === "id" && typeof v === "string" && v.length > 20 ? "<id>" : v,
    ),
  );
}

describe("export / import", () => {
  it("round-trips our own files exactly (apart from item ids)", () => {
    for (const sample of [experiencedSample, customSample]) {
      const res = importResume(exportResume(sample));
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(withoutItemIds(res.resume)).toEqual(withoutItemIds(sample));
      expect(res.notes).toEqual([]);
    }
  });

  it("exports valid JSON Resume without internal ids", () => {
    const json = JSON.parse(exportResume(experiencedSample));
    expect(json.$schema).toContain("jsonresume");
    expect(json.work[0].id).toBeUndefined();
    expect(json.work[0].name).toBe("Ledgerly");
  });

  it("imports a plain JSON Resume file from another tool", () => {
    const other = {
      basics: {
        name: "Test Person",
        email: "test@example.com",
        image: "https://example.com/me.jpg",
      },
      work: [
        {
          company: "Old Format Ltd",
          position: "Engineer",
          startDate: "2019-01-01",
          highlights: ["Did things"],
        },
      ],
      skills: [{ name: "Web", keywords: ["HTML"] }],
      interests: [{ name: "Chess", keywords: ["openings"] }],
      references: [{ name: "Available on request" }],
    };
    const res = importResume(JSON.stringify(other));
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.resume.work[0].name).toBe("Old Format Ltd");
    expect(res.resume.meta.customSections.map((c) => c.title)).toEqual(["Interests", "References"]);
    expect(res.resume.meta.customSections[0].content).toBe("- Chess — openings");
    expect(res.resume.meta.layout.order).toEqual([
      "work",
      "skills",
      ...res.resume.meta.customSections.map((c) => `custom:${c.id}`),
    ]);
    expect(res.notes.join(" ")).toMatch(/photo/);
  });

  it("accepts files whose only content is a summary or other sections", () => {
    const res = importResume(JSON.stringify({ basics: { summary: "Designer." }, projects: [{ name: "App" }] }));
    expect(res).toMatchObject({ ok: true });
    if (res.ok) expect(res.resume.meta.layout.order).toEqual(["summary", "projects"]);
  });

  it("rejects bad files with a helpful message", () => {
    expect(importResume("not json")).toMatchObject({ ok: false });
    expect(importResume("[1,2]")).toMatchObject({ ok: false });
    expect(importResume("{}")).toMatchObject({
      ok: false,
      error: expect.stringMatching(/No resume/),
    });
    expect(importResume(" ".repeat(2 * 1024 * 1024 + 1))).toMatchObject({
      ok: false,
      error: expect.stringMatching(/too large/),
    });
  });
});

describe("downloadName", () => {
  it("makes a safe file name", () => {
    expect(downloadName(customSample, "pdf")).toBe("Jordan-Lukasz-Ferreira-Resume.pdf");
    expect(
      downloadName({ ...customSample, basics: { ...customSample.basics, name: "  " } }, "json"),
    ).toBe("resume.json");
  });
});
