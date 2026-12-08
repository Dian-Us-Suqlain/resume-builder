/**
 * The resume data model. Shaped like JSON Resume (https://jsonresume.org/schema) so exports
 * are a standard format; our own extras live under `meta`, which other tools ignore.
 *
 * Every field is tolerant: bad or missing values fall back to defaults instead of failing,
 * so an import from another tool keeps whatever it can.
 */
import { z } from "zod";

// Zod can compile faster validators with eval, which our Content-Security-Policy forbids;
// its feature probe would show up as a blocked eval. The plain mode is plenty fast here.
z.config({ jitless: true });

export const SCHEMA_VERSION = 1;

export const LIST_KEYS = [
  "work",
  "education",
  "skills",
  "projects",
  "certificates",
  "languages",
  "awards",
  "volunteer",
] as const;
export type ListKey = (typeof LIST_KEYS)[number];

export const BUILTIN_SECTIONS = ["summary", ...LIST_KEYS] as const;
export type BuiltinSection = (typeof BUILTIN_SECTIONS)[number];
/** A section in the layout: a built-in one, or `custom:<id>`. */
export type SectionKey = BuiltinSection | `custom:${string}`;

export const DEFAULT_TITLES: Record<BuiltinSection, string> = {
  summary: "Summary",
  work: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certificates: "Certifications",
  languages: "Languages",
  awards: "Awards",
  volunteer: "Volunteering",
};

export const TEMPLATES = ["classic", "modern", "compact", "sidebar"] as const;
export type TemplateId = (typeof TEMPLATES)[number];
export const FONTS = ["auto", "pt-serif", "lato", "pt-sans"] as const;
export type FontChoice = (typeof FONTS)[number];

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---- tolerant building blocks ----
const str = () =>
  z
    .unknown()
    .optional()
    .transform((v) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : ""));
const strList = () =>
  z
    .unknown()
    .optional()
    .transform((v) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [],
    );
const id = () =>
  z
    .unknown()
    .optional()
    .transform((v) => (typeof v === "string" && v ? v : newId()));

/** Array whose bad items are dropped one by one instead of failing the whole list. */
function list<T extends z.ZodType>(item: T) {
  return z
    .unknown()
    .optional()
    .transform((v) => {
      if (!Array.isArray(v)) return [] as z.output<T>[];
      const out: z.output<T>[] = [];
      for (const x of v) {
        if (x === null || typeof x !== "object") continue;
        const r = item.safeParse(x);
        if (r.success) out.push(r.data);
      }
      return out;
    });
}
function oneOf<T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) {
  return z
    .unknown()
    .optional()
    .transform((v) =>
      typeof v === "string" && (values as readonly string[]).includes(v)
        ? (v as T[number])
        : fallback,
    );
}
function num(min: number, max: number, fallback: number) {
  return z
    .unknown()
    .optional()
    .transform((v) =>
      typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback,
    );
}
function bool(fallback: boolean) {
  return z
    .unknown()
    .optional()
    .transform((v) => (typeof v === "boolean" ? v : fallback));
}

// ---- items ----
export const ProfileSchema = z.object({ id: id(), network: str(), username: str(), url: str() });
export const WorkSchema = z.object({
  id: id(),
  name: str(), // company
  position: str(),
  location: str(),
  url: str(),
  startDate: str(),
  endDate: str(),
  summary: str(),
  highlights: strList(),
});
export const EducationSchema = z.object({
  id: id(),
  institution: str(),
  area: str(),
  studyType: str(),
  location: str(),
  url: str(),
  startDate: str(),
  endDate: str(),
  score: str(),
  courses: strList(),
});
export const SkillSchema = z.object({ id: id(), name: str(), level: str(), keywords: strList() });
export const ProjectSchema = z.object({
  id: id(),
  name: str(),
  description: str(),
  url: str(),
  startDate: str(),
  endDate: str(),
  highlights: strList(),
});
export const CertificateSchema = z.object({
  id: id(),
  name: str(),
  issuer: str(),
  date: str(),
  url: str(),
});
export const LanguageSchema = z.object({ id: id(), language: str(), fluency: str() });
export const AwardSchema = z.object({
  id: id(),
  title: str(),
  awarder: str(),
  date: str(),
  summary: str(),
});
export const VolunteerSchema = z.object({
  id: id(),
  organization: str(),
  position: str(),
  url: str(),
  startDate: str(),
  endDate: str(),
  summary: str(),
  highlights: strList(),
});
export const CustomSectionSchema = z.object({ id: id(), title: str(), content: str() });

const defaultOrder: SectionKey[] = [
  "summary",
  "work",
  "education",
  "skills",
  "projects",
  "certificates",
  "languages",
];

function isSectionKey(v: unknown): v is SectionKey {
  return (
    typeof v === "string" &&
    ((BUILTIN_SECTIONS as readonly string[]).includes(v) ||
      (v.startsWith("custom:") && v.length > 7))
  );
}

export const SettingsSchema = z.object({
  template: oneOf(TEMPLATES, "classic"),
  font: oneOf(FONTS, "auto"),
  accentColor: z
    .unknown()
    .optional()
    .transform((v) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#1f4e79")),
  fontSize: num(9.5, 12, 10.5),
  paper: oneOf(["A4", "LETTER"] as const, "A4"),
  margins: oneOf(["narrow", "normal", "wide"] as const, "normal"),
  showPhoto: bool(false),
  fitPages: oneOf(["off", "1", "2"] as const, "1"),
});
export type Settings = z.output<typeof SettingsSchema>;

const LayoutSchema = z.object({
  order: z
    .unknown()
    .optional()
    .transform((v) => {
      if (!Array.isArray(v)) return [...defaultOrder];
      return [...new Set(v.filter(isSectionKey))];
    }),
  hidden: z
    .unknown()
    .optional()
    .transform((v) => (Array.isArray(v) ? [...new Set(v.filter(isSectionKey))] : [])),
  titles: z
    .unknown()
    .optional()
    .transform((v) => {
      const out: Record<string, string> = {};
      if (v && typeof v === "object" && !Array.isArray(v)) {
        for (const [k, t] of Object.entries(v)) if (typeof t === "string" && t.trim()) out[k] = t;
      }
      return out;
    }),
});

const obj = <T extends z.ZodType>(schema: T) =>
  z
    .unknown()
    .optional()
    .transform(
      (v) => schema.parse(v && typeof v === "object" && !Array.isArray(v) ? v : {}) as z.output<T>,
    );

export const ResumeSchema = z.object({
  basics: obj(
    z.object({
      name: str(),
      label: str(),
      email: str(),
      phone: str(),
      url: str(),
      image: z
        .unknown()
        .optional()
        .transform((v) =>
          typeof v === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(v) ? v : "",
        ),
      summary: str(),
      location: obj(z.object({ city: str(), region: str(), countryCode: str() })),
      profiles: list(ProfileSchema),
    }),
  ),
  work: list(WorkSchema),
  education: list(EducationSchema),
  skills: list(SkillSchema),
  projects: list(ProjectSchema),
  certificates: list(CertificateSchema),
  languages: list(LanguageSchema),
  awards: list(AwardSchema),
  volunteer: list(VolunteerSchema),
  meta: obj(
    z.object({
      version: z
        .unknown()
        .optional()
        .transform(() => SCHEMA_VERSION),
      customSections: list(CustomSectionSchema),
      layout: obj(LayoutSchema),
      settings: obj(SettingsSchema),
    }),
  ),
});

export type Resume = z.output<typeof ResumeSchema>;
export type Basics = Resume["basics"];
export type WorkItem = z.output<typeof WorkSchema>;
export type EducationItem = z.output<typeof EducationSchema>;
export type SkillItem = z.output<typeof SkillSchema>;
export type ProjectItem = z.output<typeof ProjectSchema>;
export type CertificateItem = z.output<typeof CertificateSchema>;
export type LanguageItem = z.output<typeof LanguageSchema>;
export type AwardItem = z.output<typeof AwardSchema>;
export type VolunteerItem = z.output<typeof VolunteerSchema>;
export type CustomSection = z.output<typeof CustomSectionSchema>;
export type ListItem<K extends ListKey> = Resume[K][number];

const ITEM_SCHEMAS: { [K in ListKey]: z.ZodType<ListItem<K>> } = {
  work: WorkSchema,
  education: EducationSchema,
  skills: SkillSchema,
  projects: ProjectSchema,
  certificates: CertificateSchema,
  languages: LanguageSchema,
  awards: AwardSchema,
  volunteer: VolunteerSchema,
} as never;

/** Parses anything into a valid resume, keeping what it can and repairing the layout. */
export function normalizeResume(input: unknown): Resume {
  const r = ResumeSchema.parse(
    input && typeof input === "object" && !Array.isArray(input) ? input : {},
  );
  // Layout must reference only custom sections that exist; every custom section must be placed.
  const customIds = new Set(r.meta.customSections.map((c) => c.id));
  const order = r.meta.layout.order.filter(
    (k) => !k.startsWith("custom:") || customIds.has(k.slice(7)),
  );
  for (const c of r.meta.customSections) {
    if (!order.includes(`custom:${c.id}`)) order.push(`custom:${c.id}`);
  }
  r.meta.layout.order = order;
  r.meta.layout.hidden = r.meta.layout.hidden.filter((k) => order.includes(k));
  return r;
}

/** True when the resume holds anything the candidate typed (used to decide what may be replaced). */
export function resumeHasContent(r: Resume): boolean {
  const b = r.basics;
  if (
    [
      b.name,
      b.label,
      b.email,
      b.phone,
      b.url,
      b.summary,
      b.image,
      b.location.city,
      b.location.countryCode,
    ].some((v) => v.trim())
  )
    return true;
  if (b.profiles.some((p) => p.url.trim() || p.network.trim() || p.username.trim())) return true;
  if (LIST_KEYS.some((k) => r[k].length > 0)) return true;
  return r.meta.customSections.some((c) => c.title.trim() || c.content.trim());
}

export function emptyResume(): Resume {
  return normalizeResume({});
}

export function emptyItem<K extends ListKey>(key: K): ListItem<K> {
  return ITEM_SCHEMAS[key].parse({}) as ListItem<K>;
}

export function sectionTitle(resume: Resume, key: SectionKey): string {
  const custom = resume.meta.layout.titles[key];
  if (custom) return custom;
  if (key.startsWith("custom:")) {
    const c = resume.meta.customSections.find((s) => `custom:${s.id}` === key);
    return c?.title.trim() || "Untitled section";
  }
  return DEFAULT_TITLES[key as BuiltinSection];
}
