/**
 * Gentle content hints. Pure functions over the resume; none of them block the download.
 * The advice is fixed text written for this site (no AI).
 */
import { parseDate, sortKey } from "@/lib/resume/dates";
import { sectionTitle, type ListKey, type Resume, type SectionKey } from "@/lib/resume/schema";
import { parseRichText } from "@/lib/text/format";

export type Hint = {
  id: string;
  level: "warn" | "info";
  message: string;
  section?: SectionKey;
  entryId?: string;
};

export const LONG_BULLET_CHARS = 220;
export const MAX_BULLETS = 6;
export const MAX_SUMMARY_WORDS = 80;
/** Scripts our fonts can't draw yet (right-to-left, Indic, CJK, emoji…). */
const UNSUPPORTED = /[֐-ࣿऀ-෿฀-࿿ᄀ-ᇿ぀-鿿가-힯\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Dated = { id: string; startDate: string; endDate: string; highlights?: string[] };

function hasContent(o: object): boolean {
  return Object.entries(o).some(
    ([k, v]) => k !== "id" && (Array.isArray(v) ? v.length > 0 : !!String(v).trim()),
  );
}

function sectionHasContent(r: Resume, key: SectionKey): boolean {
  if (key === "summary") return !!r.basics.summary.trim();
  if (key.startsWith("custom:")) {
    return !!r.meta.customSections.find((c) => `custom:${c.id}` === key)?.content.trim();
  }
  return (r[key as ListKey] as object[]).some(hasContent);
}

function allStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === "object")
    Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}

export function checkResume(r: Resume): Hint[] {
  const hints: Hint[] = [];
  const add = (h: Hint) => hints.push(h);
  const b = r.basics;

  if (!b.name.trim())
    add({
      id: "name",
      level: "warn",
      message: "Add your name: it's the first thing a recruiter reads.",
    });
  if (!b.email.trim())
    add({
      id: "email",
      level: "warn",
      message: "Add an email address so employers can contact you.",
    });
  else if (!EMAIL.test(b.email.trim()))
    add({
      id: "email-format",
      level: "warn",
      message: `"${b.email.trim()}" doesn't look like an email address.`,
    });
  if (!b.phone.trim())
    add({ id: "phone", level: "info", message: "Most resumes include a phone number." });

  const visible = r.meta.layout.order.filter((k) => !r.meta.layout.hidden.includes(k));
  for (const key of visible) {
    if (!sectionHasContent(r, key)) {
      add({
        id: `empty:${key}`,
        level: "info",
        section: key,
        message: `"${sectionTitle(r, key)}" is empty, so it won't appear on the PDF.`,
      });
    }
  }

  const words = b.summary.trim().split(/\s+/).filter(Boolean).length;
  if (words > MAX_SUMMARY_WORDS) {
    add({
      id: "summary-long",
      level: "info",
      section: "summary",
      message: `Your summary is ${words} words. Two to four sentences (under ${MAX_SUMMARY_WORDS} words) read best.`,
    });
  }

  const dated: [ListKey, Dated[]][] = [
    ["work", r.work],
    ["education", r.education],
    ["volunteer", r.volunteer],
    ["projects", r.projects],
  ];
  for (const [key, items] of dated) {
    if (!visible.includes(key)) continue;
    const title = sectionTitle(r, key);
    // Newest first, judged by end date (Present counts as newest), then start date.
    const keys = items.map((it) => sortKey(it.endDate, "end") ?? sortKey(it.startDate));
    for (let i = 1; i < keys.length; i++) {
      const prev = keys[i - 1];
      const cur = keys[i];
      if (key !== "projects" && prev !== null && cur !== null && cur > prev) {
        add({
          id: `order:${key}`,
          level: "warn",
          section: key,
          message: `"${title}" isn't newest first. Drag the most recent entry to the top.`,
        });
        break;
      }
    }
    for (const it of items) {
      const start = sortKey(it.startDate);
      const end = sortKey(it.endDate, "end");
      if (start !== null && end !== null && end < start) {
        add({
          id: `range:${it.id}`,
          level: "warn",
          section: key,
          entryId: it.id,
          message: "The end date is before the start date.",
        });
      }
      for (const [field, value] of [
        ["start", it.startDate],
        ["end", it.endDate],
      ] as const) {
        if (value.trim() && !parseDate(value)) {
          add({
            id: `date:${it.id}:${field}`,
            level: "info",
            section: key,
            entryId: it.id,
            message: `"${value.trim()}" isn't a date we can read, so it's shown as typed. Try "2021-03" or "Mar 2021".`,
          });
        }
      }
      const bullets = it.highlights ?? [];
      if (bullets.length > MAX_BULLETS) {
        add({
          id: `many:${it.id}`,
          level: "info",
          section: key,
          entryId: it.id,
          message: `${bullets.length} bullet points: the best ${MAX_BULLETS} or fewer make a stronger entry.`,
        });
      }
      if (bullets.some((x) => x.length > LONG_BULLET_CHARS)) {
        add({
          id: `long:${it.id}`,
          level: "info",
          section: key,
          entryId: it.id,
          message: "A bullet runs over two lines. Shorter bullets are easier to scan.",
        });
      }
      if (bullets.some((x) => /^responsible for\b/i.test(x.trim()))) {
        add({
          id: `verb:${it.id}`,
          level: "info",
          section: key,
          entryId: it.id,
          message:
            'Start bullets with what you achieved (Led, Built, Cut, Grew…) rather than "Responsible for".',
        });
      }
    }
  }

  for (const c of r.meta.customSections) {
    for (const block of parseRichText(c.content)) {
      if (block.type === "list" && block.items.length > 10) {
        add({
          id: `custom-many:${c.id}`,
          level: "info",
          section: `custom:${c.id}`,
          message: `"${c.title || "This section"}" has many bullets; consider trimming it.`,
        });
        break;
      }
    }
  }

  const s = r.meta.settings;
  if (s.showPhoto && b.image && s.paper === "LETTER") {
    add({
      id: "photo-us",
      level: "info",
      message:
        "US employers usually expect no photo. Fine for the UK, Europe, Asia and the Middle East.",
    });
  }
  if (s.showPhoto && !b.image) {
    add({
      id: "photo-missing",
      level: "info",
      message: "Photo is switched on but none is uploaded.",
    });
  }
  if (s.template === "sidebar") {
    add({
      id: "sidebar-ats",
      level: "info",
      message:
        "Two-column layouts are slightly less safe with applicant tracking systems. Classic, Modern and Compact are the safest.",
    });
  }
  const { image: _image, ...basicsText } = b;
  void _image;
  if (allStrings({ ...r, basics: basicsText }).some((t) => UNSUPPORTED.test(t))) {
    add({
      id: "script",
      level: "warn",
      message:
        "Some characters (for example Urdu, Arabic, Hindi, Chinese or emoji) can't be shown by the resume fonts yet and may appear blank.",
    });
  }
  return hints;
}
