/** Which fields each built-in section shows, with labels and examples in good resume style. */
import type { ListKey } from "@/lib/resume/schema";

export type FieldKind = "text" | "textarea" | "lines" | "comma" | "start" | "end";
export type FieldDef = {
  name: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  hint?: string;
  half?: boolean;
};

export const LIST_FIELDS: Record<ListKey, FieldDef[]> = {
  work: [
    {
      name: "position",
      label: "Job title",
      kind: "text",
      placeholder: "Marketing Manager",
      half: true,
    },
    { name: "name", label: "Company", kind: "text", placeholder: "Acme Ltd", half: true },
    { name: "location", label: "Location", kind: "text", placeholder: "Lahore", half: true },
    { name: "startDate", label: "Start", kind: "start", half: true },
    { name: "endDate", label: "End", kind: "end", half: true },
    {
      name: "summary",
      label: "Description",
      kind: "textarea",
      hint: "(optional)",
      placeholder: "One line about the company or role.",
    },
    {
      name: "highlights",
      label: "Achievements",
      kind: "lines",
      hint: "one per line",
      placeholder:
        "Cut checkout time by 30% by redesigning the payment step\nHired and trained a team of four",
    },
  ],
  education: [
    { name: "studyType", label: "Degree", kind: "text", placeholder: "BSc", half: true },
    {
      name: "area",
      label: "Field of study",
      kind: "text",
      placeholder: "Computer Science",
      half: true,
    },
    {
      name: "institution",
      label: "School or university",
      kind: "text",
      placeholder: "University of the Punjab",
      half: true,
    },
    { name: "location", label: "Location", kind: "text", half: true },
    { name: "startDate", label: "Start", kind: "start", half: true },
    { name: "endDate", label: "End", kind: "end", half: true },
    {
      name: "score",
      label: "Grade",
      kind: "text",
      hint: "(optional)",
      placeholder: "3.7 GPA, First Class, A*",
      half: true,
    },
    {
      name: "courses",
      label: "Details",
      kind: "lines",
      hint: "one per line, optional",
      placeholder: "Final project: …",
    },
  ],
  skills: [
    { name: "name", label: "Group", kind: "text", placeholder: "Software", half: true },
    {
      name: "level",
      label: "Level",
      kind: "text",
      hint: "(optional)",
      placeholder: "Advanced",
      half: true,
    },
    {
      name: "keywords",
      label: "Skills",
      kind: "comma",
      hint: "separated by commas",
      placeholder: "Excel, SQL, Power BI",
    },
  ],
  projects: [
    { name: "name", label: "Project name", kind: "text", half: true },
    {
      name: "url",
      label: "Link",
      kind: "text",
      hint: "(optional)",
      placeholder: "example.com/project",
      half: true,
    },
    { name: "startDate", label: "Start", kind: "start", half: true },
    { name: "endDate", label: "End", kind: "end", half: true },
    { name: "description", label: "Description", kind: "textarea" },
    { name: "highlights", label: "Results", kind: "lines", hint: "one per line, optional" },
  ],
  certificates: [
    {
      name: "name",
      label: "Certificate",
      kind: "text",
      placeholder: "Google Data Analytics",
      half: true,
    },
    { name: "issuer", label: "Issued by", kind: "text", half: true },
    { name: "date", label: "Date", kind: "start", half: true },
    { name: "url", label: "Link", kind: "text", hint: "(optional)", half: true },
  ],
  languages: [
    { name: "language", label: "Language", kind: "text", placeholder: "English", half: true },
    { name: "fluency", label: "Level", kind: "text", placeholder: "Fluent", half: true },
  ],
  awards: [
    { name: "title", label: "Award", kind: "text", half: true },
    { name: "awarder", label: "Given by", kind: "text", half: true },
    { name: "date", label: "Date", kind: "start", half: true },
    { name: "summary", label: "Description", kind: "textarea", hint: "(optional)" },
  ],
  volunteer: [
    { name: "position", label: "Role", kind: "text", half: true },
    { name: "organization", label: "Organisation", kind: "text", half: true },
    { name: "startDate", label: "Start", kind: "start", half: true },
    { name: "endDate", label: "End", kind: "end", half: true },
    { name: "summary", label: "Description", kind: "textarea", hint: "(optional)" },
    { name: "highlights", label: "Achievements", kind: "lines", hint: "one per line, optional" },
  ],
};

/** One-line label for a collapsed entry card. */
export function entryLabel(key: ListKey, item: Record<string, unknown>): string {
  const s = (k: string) => (typeof item[k] === "string" ? (item[k] as string).trim() : "");
  const pair = (a: string, b: string) => [a, b].filter(Boolean).join(" at ");
  switch (key) {
    case "work":
      return pair(s("position"), s("name"));
    case "volunteer":
      return pair(s("position"), s("organization"));
    case "education":
      return [[s("studyType"), s("area")].filter(Boolean).join(" "), s("institution")]
        .filter(Boolean)
        .join(", ");
    case "skills":
      return (
        s("name") || (Array.isArray(item.keywords) ? (item.keywords as string[]).join(", ") : "")
      );
    case "languages":
      return s("language");
    case "awards":
      return s("title");
    default:
      return s("name");
  }
}

export const ADD_LABELS: Record<ListKey, string> = {
  work: "Add a job",
  education: "Add education",
  skills: "Add a skill group",
  projects: "Add a project",
  certificates: "Add a certificate",
  languages: "Add a language",
  awards: "Add an award",
  volunteer: "Add volunteering",
};
