import { describe, expect, it } from "vitest";
import { emptyItem, emptyResume, normalizeResume, sectionTitle } from "./schema";

describe("schema", () => {
  it("has sensible defaults: A4, classic, fit to one page", () => {
    const r = emptyResume();
    expect(r.meta.settings).toMatchObject({
      paper: "A4",
      template: "classic",
      fitPages: "1",
      fontSize: 10.5,
    });
    expect(r.meta.layout.order[0]).toBe("summary");
    expect(r.work).toEqual([]);
  });

  it("repairs bad values field by field instead of failing", () => {
    const r = normalizeResume({
      basics: {
        name: 42,
        email: null,
        image: "https://tracker.example.com/x.png",
        profiles: "nope",
      },
      work: [{ position: "Dev", highlights: ["a", 3, "b"] }, "garbage", null],
      meta: { settings: { paper: "A3", fontSize: 40, accentColor: "red", template: "modern" } },
    });
    expect(r.basics.name).toBe("42");
    expect(r.basics.email).toBe("");
    expect(r.basics.image).toBe(""); // only embedded images are kept, never remote URLs
    expect(r.basics.profiles).toEqual([]);
    expect(r.work).toHaveLength(1);
    expect(r.work[0].highlights).toEqual(["a", "b"]);
    expect(r.work[0].id).toBeTruthy();
    expect(r.meta.settings).toMatchObject({
      paper: "A4",
      fontSize: 12,
      accentColor: "#1f4e79",
      template: "modern",
    });
  });

  it("accepts nothing at all", () => {
    for (const x of [undefined, null, 7, "x", []])
      expect(normalizeResume(x).meta.settings.paper).toBe("A4");
  });

  it("keeps the layout consistent with custom sections", () => {
    const r = normalizeResume({
      meta: {
        customSections: [
          { id: "a", title: "Talks", content: "" },
          { id: "b", title: "", content: "" },
        ],
        layout: {
          order: ["work", "custom:a", "custom:gone", "bogus"],
          hidden: ["custom:gone", "work"],
        },
      },
    });
    expect(r.meta.layout.order).toEqual(["work", "custom:a", "custom:b"]);
    expect(r.meta.layout.hidden).toEqual(["work"]);
    expect(sectionTitle(r, "custom:a")).toBe("Talks");
    expect(sectionTitle(r, "custom:b")).toBe("Untitled section");
    expect(sectionTitle(r, "work")).toBe("Experience");
  });

  it("creates empty items with ids", () => {
    const a = emptyItem("work");
    const b = emptyItem("work");
    expect(a.id).not.toBe(b.id);
    expect(a.highlights).toEqual([]);
  });
});
