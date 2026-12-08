/** Self-hosted, open-licence fonts (public/fonts) registered with react-pdf. */
import { Font } from "@react-pdf/renderer";
import type { FontChoice, TemplateId } from "@/lib/resume/schema";

export const FONT_FAMILIES = {
  "pt-serif": { family: "PT Serif", dir: "pt-serif", label: "PT Serif (serif)" },
  lato: { family: "Lato", dir: "lato", label: "Lato (sans)" },
  "pt-sans": { family: "PT Sans", dir: "pt-sans", label: "PT Sans (sans)" },
} as const;
export type FontId = keyof typeof FONT_FAMILIES;

export const TEMPLATE_FONTS: Record<TemplateId, FontId> = {
  classic: "pt-serif",
  modern: "lato",
  compact: "pt-sans",
  sidebar: "lato",
};

export function fontFor(template: TemplateId, choice: FontChoice): FontId {
  return choice === "auto" ? TEMPLATE_FONTS[template] : choice;
}

let registeredBase: string | null = null;

/**
 * @param base where the font folders are: a URL in the browser ("/fonts" resolved against the
 *   page), or an absolute folder path in Node tests.
 */
export function registerFonts(base: string): void {
  if (registeredBase === base) return;
  registeredBase = base;
  for (const { family, dir } of Object.values(FONT_FAMILIES)) {
    const src = (file: string) => `${base}/${dir}/${file}.ttf`;
    Font.register({
      family,
      fonts: [
        { src: src("Regular") },
        { src: src("Italic"), fontStyle: "italic" },
        { src: src("Bold"), fontWeight: "bold" },
        { src: src("BoldItalic"), fontWeight: "bold", fontStyle: "italic" },
      ],
    });
  }
  // Never split words with hyphens: resumes read better unbroken, and ATS keyword matching too.
  Font.registerHyphenationCallback((word) => [word]);
}
