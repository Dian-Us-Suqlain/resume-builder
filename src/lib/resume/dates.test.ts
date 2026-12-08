import { describe, expect, it } from "vitest";
import { dateStyle, formatDate, formatRange, parseDate, sortKey } from "./dates";

describe("dates", () => {
  it.each([
    ["2021-03", "Mar 2021"],
    ["2021/3", "Mar 2021"],
    ["03/2021", "Mar 2021"],
    ["March 2021", "Mar 2021"],
    ["sept. 2020", "Sep 2020"],
    ["2019", "2019"],
    ["present", "Present"],
    ["Summer 2020", "Summer 2020"],
    ["2021-13", "2021-13"],
  ])("formats %s as %s", (input, out) => expect(formatDate(input)).toBe(out));

  it("only accepts real month names", () => {
    expect(parseDate("Junior 2021")).toBeNull();
    expect(parseDate("Market 2019")).toBeNull();
    expect(formatDate("Decade 2020")).toBe("Decade 2020");
    expect(formatDate("June 2021")).toBe("Jun 2021");
    expect(formatDate("Sept 2021")).toBe("Sep 2021");
  });

  it("treats a year-only end date as the end of that year", () => {
    expect(sortKey("2021", "end")! > sortKey("2021-05")!).toBe(true);
    expect(sortKey("2021")! < sortKey("2021-05")!).toBe(true);
  });

  it("parses and rejects", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("1800")).toBeNull();
    expect(parseDate("Now")).toEqual({ kind: "present" });
  });

  it("sorts with present last", () => {
    expect(sortKey("2020-05")! < sortKey("2021")!).toBe(true);
    expect(sortKey("Present")! > sortKey("2099-12")!).toBe(true);
    expect(sortKey("whenever")).toBeNull();
  });

  it("builds ranges", () => {
    expect(formatRange("2021-03", "Present")).toBe("Mar 2021 – Present");
    expect(formatRange("2020", "2020")).toBe("2020");
    expect(formatRange("", "2020")).toBe("2020");
    expect(formatRange("", "")).toBe("");
  });

  it("recognises styles", () => {
    expect(dateStyle("2021-03")).toBe("iso");
    expect(dateStyle("03/2021")).toBe("numeric");
    expect(dateStyle("Mar 2021")).toBe("month-name");
    expect(dateStyle("2021")).toBe("year");
    expect(dateStyle("present")).toBe("present");
    expect(dateStyle("Q3")).toBe("other");
  });
});
