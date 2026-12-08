import { describe, expect, it } from "vitest";
import { linesToList, parseInline, parseRichText, runsText } from "./format";

describe("parseRichText", () => {
  it("makes bullets from -, • and * lines, and paragraphs from the rest", () => {
    const blocks = parseRichText("Intro line\nsecond line\n\n- one\n• two\n* three\nAfter");
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "list", "paragraph"]);
    expect(
      runsText((blocks[0] as Extract<(typeof blocks)[number], { type: "paragraph" }>).runs),
    ).toBe("Intro line\nsecond line");
    const list = blocks[1] as { items: Parameters<typeof runsText>[0][] };
    expect(list.items.map(runsText)).toEqual(["one", "two", "three"]);
  });

  it("does not mistake bold at the start of a line for a bullet", () => {
    const blocks = parseRichText("**Lead** of the team");
    expect(blocks[0].type).toBe("paragraph");
  });

  it("handles empty and whitespace input", () => {
    expect(parseRichText("")).toEqual([]);
    expect(parseRichText("  \n\n -  \n")).toEqual([]);
  });

  it("normalises Windows line endings", () => {
    expect(parseRichText("- a\r\n- b")[0]).toMatchObject({ type: "list" });
  });
});

describe("parseInline", () => {
  it("finds bold, italic, links and emails", () => {
    const runs = parseInline(
      "Built **fast** _tools_, see https://example.com/x. Mail me@example.com!",
    );
    expect(runs).toEqual([
      { text: "Built " },
      { text: "fast", bold: true },
      { text: " " },
      { text: "tools", italic: true },
      { text: ", see " },
      { text: "https://example.com/x", link: "https://example.com/x" },
      { text: ". Mail " },
      { text: "me@example.com", link: "mailto:me@example.com" },
      { text: "!" },
    ]);
  });

  it("leaves snake_case words and lone markers alone", () => {
    expect(parseInline("use snake_case_names and 2 * 3")).toEqual([
      { text: "use snake_case_names and 2 * 3" },
    ]);
    expect(parseInline("**not closed")).toEqual([{ text: "**not closed" }]);
  });

  it("links www. addresses with https", () => {
    expect(parseInline("www.example.com")[0]).toEqual({
      text: "www.example.com",
      link: "https://www.example.com",
    });
  });

  it("never produces markup from typed HTML", () => {
    expect(runsText(parseInline("<script>alert(1)</script>"))).toBe("<script>alert(1)</script>");
  });
});

describe("linesToList", () => {
  it("strips markers and empty lines", () => {
    expect(linesToList("- a\n\n• b\nc  \n   ")).toEqual(["a", "b", "c"]);
  });
});
