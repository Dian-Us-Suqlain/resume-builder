import { describe, expect, it } from "vitest";
import { checkResume } from "./index";
import { SAMPLES } from "@/fixtures/samples";
import { emptyResume, type Resume } from "@/lib/resume/schema";

const ids = (r: Resume) => checkResume(r).map((h) => h.id);
const edit = (base: Resume, fn: (r: Resume) => void): Resume => {
  const r = structuredClone(base);
  fn(r);
  return r;
};

describe("checkResume", () => {
  it("finds nothing to warn about in the clean samples", () => {
    for (const s of Object.values(SAMPLES))
      expect(checkResume(s).filter((h) => h.level === "warn")).toEqual([]);
    expect(ids(SAMPLES.junior)).toEqual([]);
  });

  it("asks for name and email, and flags a bad email", () => {
    expect(ids(emptyResume())).toEqual(expect.arrayContaining(["name", "email", "phone"]));
    expect(ids(edit(SAMPLES.junior, (r) => (r.basics.email = "alex at example")))).toContain(
      "email-format",
    );
  });

  it("notes empty visible sections but not hidden ones", () => {
    const r = edit(SAMPLES.junior, (r) => (r.projects = []));
    expect(ids(r)).toContain("empty:projects");
    expect(ids(edit(r, (x) => x.meta.layout.hidden.push("projects")))).not.toContain(
      "empty:projects",
    );
  });

  it("flags entries that aren't newest first, and end before start", () => {
    const r = edit(SAMPLES.experienced, (r) => r.work.reverse());
    expect(ids(r)).toContain("order:work");
    const bad = edit(SAMPLES.junior, (r) => {
      r.work[0].startDate = "2024-05";
      r.work[0].endDate = "2023-01";
    });
    expect(ids(bad)).toContain(`range:${bad.work[0].id}`);
  });

  it("accepts a year-only end in the same year as a month start", () => {
    const r = edit(SAMPLES.junior, (r) => {
      r.work[0].startDate = "2021-05";
      r.work[0].endDate = "2021";
    });
    expect(ids(r)).not.toContain(`range:${r.work[0].id}`);
  });

  it("explains unreadable dates", () => {
    const r = edit(SAMPLES.junior, (r) => (r.work[0].startDate = "Summer 2020"));
    expect(ids(r)).toContain(`date:${r.work[0].id}:start`);
  });

  it("gives bullet advice", () => {
    const r = edit(SAMPLES.junior, (r) => {
      r.work[0].highlights = [
        "Responsible for the website",
        "x".repeat(250),
        "a",
        "b",
        "c",
        "d",
        "e",
      ];
    });
    const id = r.work[0].id;
    expect(ids(r)).toEqual(expect.arrayContaining([`verb:${id}`, `long:${id}`, `many:${id}`]));
  });

  it("flags a long summary", () => {
    expect(ids(edit(SAMPLES.junior, (r) => (r.basics.summary = "word ".repeat(90))))).toContain(
      "summary-long",
    );
  });

  it("warns about scripts the fonts can't draw, but not about the photo data", () => {
    expect(ids(edit(SAMPLES.junior, (r) => (r.languages[0].language = "اردو")))).toContain(
      "script",
    );
    expect(ids(edit(SAMPLES.junior, (r) => (r.basics.summary += " 🚀")))).toContain("script");
    expect(
      ids(edit(SAMPLES.junior, (r) => (r.basics.image = "data:image/jpeg;base64,4pyF"))),
    ).not.toContain("script");
  });

  it("notes photo and template choices", () => {
    const r = edit(SAMPLES.junior, (r) => {
      r.basics.image = "data:image/jpeg;base64,AAAA";
      r.meta.settings = {
        ...r.meta.settings,
        showPhoto: true,
        paper: "LETTER",
        template: "sidebar",
      };
    });
    expect(ids(r)).toEqual(expect.arrayContaining(["photo-us", "sidebar-ats"]));
  });
});
