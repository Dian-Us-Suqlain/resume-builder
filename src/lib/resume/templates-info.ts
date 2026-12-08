import type { TemplateId } from "./schema";

export const TEMPLATE_INFO: Record<TemplateId, { name: string; blurb: string }> = {
  classic: { name: "Classic", blurb: "Serif, centred, timeless" },
  modern: { name: "Modern", blurb: "Clean sans with colour" },
  compact: { name: "Compact", blurb: "Dense, fits more on a page" },
  sidebar: { name: "Sidebar", blurb: "Two columns, less ATS-safe" },
};
