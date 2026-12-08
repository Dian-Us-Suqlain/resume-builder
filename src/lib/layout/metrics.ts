/**
 * Turns the candidate's settings plus a "density" level into concrete sizes.
 * Density 0 is exactly what they chose; each step tightens spacing and type a little,
 * never below readable floors. Auto-fit searches over these levels.
 */
import type { Settings } from "@/lib/resume/schema";

export const MAX_DENSITY = 5;
export const MIN_FONT_PT = 9.5;
export const MIN_MARGIN_MM = 12;
const MM = 72 / 25.4;
const MARGIN_MM = { narrow: 12, normal: 18, wide: 24 } as const;

export type Metrics = {
  density: number;
  fontSize: number;
  lineHeight: number;
  /** Space before a section heading, in pt. */
  sectionGap: number;
  /** Space between entries, in pt. */
  itemGap: number;
  /** Page margin, in pt. */
  margin: number;
  nameSize: number;
};

export function metricsFor(settings: Pick<Settings, "fontSize" | "margins">, density = 0): Metrics {
  const d = Math.max(0, Math.min(MAX_DENSITY, Math.round(density)));
  const base = Math.max(MIN_FONT_PT, settings.fontSize);
  const fontSize = Math.max(MIN_FONT_PT, base - 0.25 * d);
  const scale = 1 - 0.12 * d;
  const marginMm = Math.max(MIN_MARGIN_MM, MARGIN_MM[settings.margins] - 1.5 * d);
  return {
    density: d,
    fontSize,
    lineHeight: Math.max(1.2, 1.35 - 0.03 * d),
    sectionGap: Math.max(4, fontSize * 1.25 * scale),
    itemGap: Math.max(2, fontSize * 0.75 * scale),
    margin: marginMm * MM,
    nameSize: fontSize * 2.2,
  };
}
