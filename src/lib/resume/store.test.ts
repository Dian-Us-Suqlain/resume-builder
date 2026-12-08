// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, hasSavedResume, useResumeStore } from "./store";
import { emptyResume } from "./schema";
import { juniorSample } from "@/fixtures/samples";

const s = () => useResumeStore.getState();

beforeEach(() => {
  localStorage.clear();
  useResumeStore.setState({
    resume: emptyResume(),
    past: [],
    future: [],
    lastKey: null,
    lastAt: 0,
  });
});

describe("store", () => {
  it("adds, updates, duplicates, moves and removes entries", () => {
    const a = s().addItem("work");
    s().updateItem("work", a, { position: "Dev" });
    const b = s().duplicateItem("work", a)!;
    expect(s().resume.work.map((w) => w.position)).toEqual(["Dev", "Dev"]);
    s().updateItem("work", b, { position: "Lead" });
    s().moveItem("work", 1, 0);
    expect(s().resume.work.map((w) => w.position)).toEqual(["Lead", "Dev"]);
    s().removeItem("work", a);
    expect(s().resume.work.map((w) => w.id)).toEqual([b]);
  });

  it("adding an entry to a section that isn't shown adds the section", () => {
    s().addItem("awards");
    expect(s().resume.meta.layout.order).toContain("awards");
  });

  it("manages custom sections, hiding, renaming and order", () => {
    const id = s().addCustomSection("Talks");
    const key = `custom:${id}` as const;
    s().updateCustomSection(id, { content: "- one" });
    expect(s().resume.meta.customSections[0]).toMatchObject({ title: "Talks", content: "- one" });
    s().setHidden("work", true);
    expect(s().resume.meta.layout.hidden).toEqual(["work"]);
    s().setHidden("work", false);
    s().renameSection("work", "Career");
    expect(s().resume.meta.layout.titles.work).toBe("Career");
    s().renameSection("work", " ");
    expect(s().resume.meta.layout.titles.work).toBeUndefined();
    const order = s().resume.meta.layout.order;
    s().moveSection(order.indexOf(key), 0);
    expect(s().resume.meta.layout.order[0]).toBe(key);
    s().removeSection(key);
    expect(s().resume.meta.customSections).toEqual([]);
    expect(s().resume.meta.layout.order).not.toContain(key);
  });

  it("removing a built-in section keeps its entries for later", () => {
    s().addItem("skills");
    s().removeSection("skills");
    expect(s().resume.skills).toHaveLength(1);
    s().addSection("skills");
    expect(s().resume.meta.layout.order).toContain("skills");
  });

  it("undoes deletes and resets; typing in one field is one undo step", () => {
    vi.useFakeTimers();
    s().setBasics({ name: "A" });
    s().setBasics({ name: "Al" });
    s().setBasics({ name: "Alex" });
    vi.advanceTimersByTime(2000);
    s().setBasics({ email: "a@example.com" });
    s().undo();
    expect(s().resume.basics).toMatchObject({ name: "Alex", email: "" });
    s().undo();
    expect(s().resume.basics.name).toBe("");
    s().redo();
    expect(s().resume.basics.name).toBe("Alex");
    s().reset();
    expect(s().resume.basics.name).toBe("");
    s().undo();
    expect(s().resume.basics.name).toBe("Alex");
    vi.useRealTimers();
  });

  it("loading a sample is undoable", () => {
    s().setBasics({ name: "Mine" });
    s().load(juniorSample);
    expect(s().resume.basics.name).toBe("Alex Morgan");
    s().undo();
    expect(s().resume.basics.name).toBe("Mine");
  });

  it("saves to and restores from localStorage, repairing damaged data", async () => {
    s().load(juniorSample);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).state.resume.basics.name).toBe(
      "Alex Morgan",
    );
    expect(hasSavedResume()).toBe(true);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { resume: { basics: { name: "Restored" }, work: "bad" } },
      }),
    );
    await useResumeStore.persist.rehydrate();
    expect(s().resume.basics.name).toBe("Restored");
    expect(s().resume.work).toEqual([]);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 0, state: { resume: { basics: { name: "Old" } } } }),
    );
    await useResumeStore.persist.rehydrate();
    expect(s().resume.basics.name).toBe("Old");
    expect(s().resume.meta.settings.paper).toBe("A4");

    // Anything typed counts as a saved resume (so the landing page never offers to replace it).
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: { resume: { skills: [{ name: "SQL" }] } } }));
    expect(hasSavedResume()).toBe(true);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: { resume: {} } }));
    expect(hasSavedResume()).toBe(false);

    localStorage.setItem(STORAGE_KEY, "{broken");
    expect(hasSavedResume()).toBe(false);
  });
});
