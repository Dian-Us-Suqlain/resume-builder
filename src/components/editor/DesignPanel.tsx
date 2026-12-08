"use client";
import clsx from "clsx";
import { Check } from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";
import { FONT_FAMILIES, TEMPLATE_FONTS } from "@/lib/pdf/fonts";
import { TEMPLATES, type FontChoice, type Settings } from "@/lib/resume/schema";
import { Checkbox, Select } from "@/components/ui/fields";
import { TEMPLATE_INFO } from "@/lib/resume/templates-info";

const ACCENTS = ["#1f4e79", "#0f766e", "#7c2d12", "#6d28d9", "#be123c", "#334155"];

export function DesignPanel() {
  const settings = useResumeStore((s) => s.resume.meta.settings);
  const hasPhoto = useResumeStore((s) => !!s.resume.basics.image);
  const set = useResumeStore((s) => s.setSettings);
  const update = (patch: Partial<Settings>) => set(patch);

  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-900">Template</legend>
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => {
            const selected = settings.template === t;
            return (
              <label
                key={t}
                className={clsx(
                  "relative cursor-pointer overflow-hidden rounded-lg border-2 bg-white transition focus-within:ring-2 focus-within:ring-indigo-500",
                  selected ? "border-indigo-600" : "border-slate-200 hover:border-slate-300",
                )}
              >
                <input
                  type="radio"
                  name="template"
                  value={t}
                  checked={selected}
                  onChange={() => update({ template: t })}
                  className="sr-only"
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static thumbnails */}
                <img
                  src={`/templates/${t}.png`}
                  alt=""
                  className="aspect-[210/297] w-full border-b border-slate-100 object-cover object-top"
                />
                <span className="block px-2 py-1.5">
                  <span className="block text-sm font-medium text-slate-900">
                    {TEMPLATE_INFO[t].name}
                  </span>
                  <span className="block text-xs text-slate-500">{TEMPLATE_INFO[t].blurb}</span>
                </span>
                {selected ? (
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-indigo-600 p-0.5 text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden />
                  </span>
                ) : null}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-900">Accent colour</legend>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Accent colour ${c}`}
              aria-pressed={settings.accentColor === c}
              onClick={() => update({ accentColor: c })}
              className={clsx(
                "h-8 w-8 rounded-full ring-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-600",
                settings.accentColor === c && "ring-2 ring-slate-900",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
          <label className="ml-1 inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="color"
              value={settings.accentColor}
              onChange={(e) => update({ accentColor: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-300"
            />
            Custom
          </label>
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select<FontChoice>
          label="Font"
          value={settings.font}
          onChange={(v) => update({ font: v })}
          options={[
            {
              value: "auto",
              label: `Template default (${FONT_FAMILIES[TEMPLATE_FONTS[settings.template]].family})`,
            },
            ...Object.entries(FONT_FAMILIES).map(([value, f]) => ({
              value: value as FontChoice,
              label: f.label,
            })),
          ]}
        />
        <Select
          label="Text size"
          value={String(settings.fontSize)}
          onChange={(v) => update({ fontSize: Number(v) })}
          options={["9.5", "10", "10.5", "11", "11.5", "12"].map((v) => ({
            value: v,
            label: `${v} pt${v === "10.5" ? " (default)" : ""}`,
          }))}
        />
        <Select<Settings["paper"]>
          label="Paper"
          value={settings.paper}
          onChange={(v) => update({ paper: v })}
          options={[
            { value: "A4", label: "A4 (most countries)" },
            { value: "LETTER", label: "US Letter (US, Canada)" },
          ]}
        />
        <Select<Settings["margins"]>
          label="Margins"
          value={settings.margins}
          onChange={(v) => update({ margins: v })}
          options={[
            { value: "narrow", label: "Narrow" },
            { value: "normal", label: "Normal" },
            { value: "wide", label: "Wide" },
          ]}
        />
        <Select<Settings["fitPages"]>
          label="Fit to pages"
          value={settings.fitPages}
          onChange={(v) => update({ fitPages: v })}
          options={[
            { value: "1", label: "Fit on 1 page" },
            { value: "2", label: "Fit on 2 pages" },
            { value: "off", label: "Off (use my sizes exactly)" },
          ]}
        />
      </div>
      <p className="-mt-3 text-sm text-slate-500">
        Fitting tightens spacing and text size a little (never below 9.5 pt) until the resume fits.
      </p>
      {hasPhoto ? (
        <Checkbox
          label="Show my photo"
          checked={settings.showPhoto}
          onChange={(v) => update({ showPhoto: v })}
        />
      ) : null}
    </div>
  );
}
