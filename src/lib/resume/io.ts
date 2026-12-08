/** Export to and import from JSON Resume files (ours, or from other tools). */
import { normalizeResume, newId, resumeHasContent, type Resume } from "./schema";

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const JSON_RESUME_SCHEMA =
  "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json";

/** Internal ids are not part of the format; they are re-created on import. */
function stripIds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripIds);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) if (k !== "id") out[k] = stripIds(v);
    return out;
  }
  return value;
}

export function exportResume(resume: Resume): string {
  const { meta, ...rest } = resume;
  // Custom sections keep their ids because the layout order refers to them.
  const data = {
    $schema: JSON_RESUME_SCHEMA,
    ...(stripIds(rest) as object),
    meta: { ...meta, customSections: meta.customSections },
  };
  return JSON.stringify(data, null, 2);
}

export type ImportResult =
  { ok: true; resume: Resume; notes: string[] } | { ok: false; error: string };

export function importResume(text: string): ImportResult {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    return { ok: false, error: "That file is too large (over 2 MB) to be a resume file." };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error:
        "That file isn't valid JSON. Choose a resume file exported from this site or another JSON Resume tool.",
    };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "That file doesn't contain a resume." };
  }
  const src = raw as Record<string, unknown>;
  const notes: string[] = [];
  const input: Record<string, unknown> = { ...src };

  // Older JSON Resume files used `company` and `website`.
  if (Array.isArray(src.work)) {
    input.work = src.work.map((w) =>
      w && typeof w === "object"
        ? {
            ...w,
            name: (w as Record<string, unknown>).name ?? (w as Record<string, unknown>).company,
            url: (w as Record<string, unknown>).url ?? (w as Record<string, unknown>).website,
          }
        : w,
    );
  }

  // Sections we don't have a form for become custom text sections, so nothing is lost.
  const meta = (
    src.meta && typeof src.meta === "object" ? { ...(src.meta as object) } : {}
  ) as Record<string, unknown>;
  const custom: { id: string; title: string; content: string }[] = Array.isArray(
    meta.customSections,
  )
    ? [...(meta.customSections as never[])]
    : [];
  const extra: [string, string, (x: Record<string, unknown>) => string][] = [
    ["interests", "Interests", (x) => line(x.name, list(x.keywords))],
    ["publications", "Publications", (x) => line(x.name, x.publisher, x.releaseDate, x.url)],
    ["references", "References", (x) => line(x.name, x.reference)],
  ];
  const layout = (
    meta.layout && typeof meta.layout === "object" ? { ...(meta.layout as object) } : {}
  ) as Record<string, unknown>;
  const order: unknown[] = Array.isArray(layout.order) ? [...layout.order] : [];
  for (const [key, title, fmt] of extra) {
    const items = src[key];
    if (!Array.isArray(items) || items.length === 0) continue;
    const lines = items
      .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
      .map((x) => `- ${fmt(x)}`)
      .filter((l) => l.length > 2);
    if (!lines.length) continue;
    const id = newId();
    custom.push({ id, title, content: lines.join("\n") });
    if (Array.isArray(layout.order)) order.push(`custom:${id}`);
    notes.push(`"${title}" was added as a text section you can edit.`);
  }
  if (src.basics && typeof src.basics === "object") {
    const image = (src.basics as Record<string, unknown>).image;
    if (typeof image === "string" && image && !image.startsWith("data:image/")) {
      notes.push("The photo link wasn't imported; you can upload a photo instead.");
    }
  }
  meta.customSections = custom;
  if (Array.isArray(layout.order)) layout.order = order;
  meta.layout = layout;
  input.meta = meta;

  const resume = normalizeResume(input);
  if (!resumeHasContent(resume)) {
    return { ok: false, error: "No resume details were found in that file." };
  }
  // A plain JSON Resume file has no layout: show every section that has content.
  const srcLayout = (src.meta as { layout?: { order?: unknown } } | undefined)?.layout;
  if (!Array.isArray(srcLayout?.order)) {
    resume.meta.layout.order = autoOrder(resume);
  }
  return { ok: true, resume, notes };
}

function line(...parts: unknown[]): string {
  return parts.filter((p) => typeof p === "string" && p.trim()).join(" — ");
}
function list(v: unknown): string {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string").join(", ") : "";
}

function autoOrder(r: Resume): Resume["meta"]["layout"]["order"] {
  const order: Resume["meta"]["layout"]["order"] = [];
  if (r.basics.summary.trim()) order.push("summary");
  for (const k of [
    "work",
    "education",
    "skills",
    "projects",
    "certificates",
    "languages",
    "awards",
    "volunteer",
  ] as const) {
    if (r[k].length) order.push(k);
  }
  for (const c of r.meta.customSections) order.push(`custom:${c.id}`);
  return order;
}

export function downloadName(resume: Resume, ext: "pdf" | "json"): string {
  const SPECIAL: Record<string, string> = {
    Ł: "L",
    ł: "l",
    Ø: "O",
    ø: "o",
    Đ: "D",
    đ: "d",
    ß: "ss",
    Æ: "AE",
    æ: "ae",
    Œ: "OE",
    œ: "oe",
    Þ: "Th",
    þ: "th",
    ı: "i",
  };
  const base = resume.basics.name
    .replace(/[ŁłØøĐđßÆæŒœÞþı]/g, (c) => SPECIAL[c])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "resume"}${ext === "pdf" ? "-Resume" : ""}.${ext}`;
}
