import { describe, expect, it, vi } from "vitest";
import { findDensity } from "./autofit";
import { metricsFor, MIN_FONT_PT, MAX_DENSITY } from "./metrics";
import { render } from "@/test/pdf";
import { countPages } from "@/lib/pdf/render";
import { SAMPLES } from "@/fixtures/samples";

/** Fake document: pages shrink as density grows. */
const fake = (pagesByDensity: number[]) => vi.fn(async (d: number) => pagesByDensity[d]);

describe("findDensity", () => {
  it("does nothing when it already fits", async () => {
    const f = fake([1, 1, 1, 1, 1, 1]);
    expect(await findDensity(f, 1)).toEqual({ density: 0, pages: 1, target: 1, fits: true });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("finds the lowest density that fits, within the render budget", async () => {
    const f = fake([2, 2, 2, 1, 1, 1]);
    expect(await findDensity(f, 1)).toEqual({ density: 3, pages: 1, target: 1, fits: true });
    expect(f.mock.calls.length).toBeLessThanOrEqual(4);
  });

  it("reports when even the tightest layout doesn't fit, and keeps normal spacing", async () => {
    expect(await findDensity(fake([3, 3, 3, 2, 2, 2]), 1)).toEqual({
      density: 0,
      pages: 3,
      target: 1,
      fits: false,
    });
  });

  it("confirms a still-correct hint with 2 renders", async () => {
    const f = fake([2, 2, 2, 1, 1, 1]);
    expect(await findDensity(f, 1, undefined, 3)).toEqual({
      density: 3,
      pages: 1,
      target: 1,
      fits: true,
    });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("still finds the right level when the hint is out of date", async () => {
    // Content got shorter: level 1 is enough now.
    expect(await findDensity(fake([2, 1, 1, 1, 1, 1]), 1, undefined, 3)).toMatchObject({
      density: 1,
      fits: true,
    });
    // Content got longer: the hint no longer fits.
    expect(await findDensity(fake([2, 2, 2, 2, 1, 1]), 1, undefined, 3)).toMatchObject({
      density: 4,
      fits: true,
    });
    // Now it fits without any tightening.
    expect(await findDensity(fake([1, 1, 1, 1, 1, 1]), 1, undefined, 3)).toMatchObject({
      density: 0,
      fits: true,
    });
    // Fitting switched off ignores the hint.
    expect(await findDensity(fake([2, 2, 2, 1, 1, 1]), null, undefined, 3)).toMatchObject({
      density: 0,
      pages: 2,
    });
  });

  it("is off when there is no target", async () => {
    expect(await findDensity(fake([2]), null)).toMatchObject({ density: 0, pages: 2, fits: true });
  });
});

describe("metricsFor", () => {
  it("never goes below the readable floors", () => {
    const m = metricsFor({ fontSize: 9.5, margins: "narrow" }, MAX_DENSITY + 3);
    expect(m.fontSize).toBe(MIN_FONT_PT);
    expect(m.margin).toBeCloseTo((12 * 72) / 25.4);
  });
  it("density 0 is exactly the chosen settings", () => {
    expect(metricsFor({ fontSize: 11, margins: "normal" }, 0).fontSize).toBe(11);
  });
});

describe("fit to one page with real PDFs", () => {
  it("fits the experienced sample on one page", async () => {
    const pagesAt = async (d: number) => countPages(await render(SAMPLES.experienced, d));
    expect(await pagesAt(0)).toBe(2);
    const result = await findDensity(pagesAt, 1);
    expect(result).toMatchObject({ pages: 1, fits: true });
    expect(result.density).toBeGreaterThan(0);
  });
});
