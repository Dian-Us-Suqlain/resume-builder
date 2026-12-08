"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { useResumeStore } from "@/lib/resume/store";
import {
  BUILTIN_SECTIONS,
  DEFAULT_TITLES,
  sectionTitle,
  type BuiltinSection,
  type ListKey,
  type SectionKey,
} from "@/lib/resume/schema";
import { undoAction, useToast } from "@/lib/toast";
import type { Hint } from "@/lib/checks";
import { Button, IconButton, TextArea, TextField } from "@/components/ui/fields";
import { SortableItem, SortableList } from "./Sortable";
import { ListSection } from "./ListSection";
import { HintList } from "./Hints";

function SummaryBody({ hints }: { hints: Hint[] }) {
  const summary = useResumeStore((s) => s.resume.basics.summary);
  const set = useResumeStore((s) => s.setBasics);
  return (
    <>
      <HintList hints={hints} />
      <TextArea
        label="Summary"
        hint="2–4 sentences"
        value={summary}
        onChange={(v) => set({ summary: v })}
        rows={4}
        placeholder="Accountant with six years of experience in audit and tax. Known for…"
      />
    </>
  );
}

function CustomBody({ id, hints }: { id: string; hints: Hint[] }) {
  const section = useResumeStore((s) => s.resume.meta.customSections.find((c) => c.id === id));
  const update = useResumeStore((s) => s.updateCustomSection);
  if (!section) return null;
  return (
    <>
      <HintList hints={hints} />
      <TextArea
        label="Text"
        hint="start lines with - for bullets; **bold**, _italic_"
        value={section.content}
        onChange={(v) => update(id, { content: v })}
        rows={4}
        placeholder={
          "- Speaker at the Example Conference 2024\n- **Volunteer** mentor for new graduates"
        }
      />
    </>
  );
}

function SectionCard({
  k,
  handle,
  hints,
  autoEdit,
}: {
  k: SectionKey;
  handle: React.ReactNode;
  hints: Hint[];
  autoEdit: boolean;
}) {
  const resume = useResumeStore((s) => s.resume);
  const setHidden = useResumeStore((s) => s.setHidden);
  const removeSection = useResumeStore((s) => s.removeSection);
  const rename = useResumeStore((s) => s.renameSection);
  const updateCustom = useResumeStore((s) => s.updateCustomSection);
  const toast = useToast((s) => s.show);
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(autoEdit);
  const bodyId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const hidden = resume.meta.layout.hidden.includes(k);
  const title = sectionTitle(resume, k);
  const isCustom = k.startsWith("custom:");
  const customId = isCustom ? k.slice(7) : "";

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  const setTitle = (v: string) => (isCustom ? updateCustom(customId, { title: v }) : rename(k, v));
  const titleValue = isCustom
    ? (resume.meta.customSections.find((c) => c.id === customId)?.title ?? "")
    : (resume.meta.layout.titles[k] ?? "");
  const sectionWarn = hints.some((h) => h.level === "warn");

  return (
    <section
      aria-label={title}
      className={clsx(
        "rounded-xl border bg-white shadow-sm",
        hidden ? "border-dashed border-slate-300" : "border-slate-200",
      )}
      data-testid={`section-${k}`}
    >
      <header className="flex items-center gap-1 px-2 py-1.5">
        {handle}
        {editing ? (
          <div className="flex-1">
            <TextField
              label="Section title"
              value={titleValue}
              placeholder={isCustom ? "e.g. Publications" : DEFAULT_TITLES[k as BuiltinSection]}
              onChange={setTitle}
              inputRef={titleRef}
            />
            <Button size="sm" variant="ghost" className="mt-1" onClick={() => setEditing(false)}>
              Done
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={bodyId}
            className="flex min-h-9 flex-1 items-center gap-2 rounded px-1 text-left font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            <ChevronDown
              className={clsx(
                "h-4 w-4 shrink-0 text-slate-400 transition-transform",
                !open && "-rotate-90",
              )}
              aria-hidden
            />
            <span className={clsx(hidden && "text-slate-400 line-through decoration-slate-300")}>
              {title}
            </span>
            {hidden ? <span className="text-xs font-normal text-slate-500">hidden</span> : null}
            {sectionWarn ? (
              <span className="h-2 w-2 rounded-full bg-amber-500" aria-label="has a suggestion" />
            ) : null}
          </button>
        )}
        {!editing ? (
          <IconButton label={`Rename ${title}`} onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" aria-hidden />
          </IconButton>
        ) : null}
        <IconButton
          label={hidden ? `Show ${title} on the resume` : `Hide ${title} from the resume`}
          aria-pressed={hidden}
          onClick={() => setHidden(k, !hidden)}
        >
          {hidden ? (
            <EyeOff className="h-4 w-4" aria-hidden />
          ) : (
            <Eye className="h-4 w-4" aria-hidden />
          )}
        </IconButton>
        <IconButton
          label={`Remove ${title} section`}
          onClick={() => {
            removeSection(k);
            toast({ message: `Removed "${title}"`, ...undoAction() });
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </IconButton>
      </header>
      {open ? (
        <div id={bodyId} className="border-t border-slate-100 p-3">
          {k === "summary" ? (
            <SummaryBody hints={hints} />
          ) : isCustom ? (
            <CustomBody id={customId} hints={hints} />
          ) : (
            <>
              <HintList hints={hints.filter((h) => !h.entryId)} />
              <ListSection sectionKey={k as ListKey} hints={hints} />
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}

function AddSection({ onAddedCustom }: { onAddedCustom: (key: SectionKey) => void }) {
  const order = useResumeStore((s) => s.resume.meta.layout.order);
  const addSection = useResumeStore((s) => s.addSection);
  const addCustom = useResumeStore((s) => s.addCustomSection);
  const [open, setOpen] = useState(false);
  const missing = BUILTIN_SECTIONS.filter((k) => !order.includes(k));
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-3">
      {open ? (
        <div className="flex flex-wrap gap-2">
          {missing.map((k) => (
            <Button
              key={k}
              size="sm"
              onClick={() => {
                addSection(k);
                setOpen(false);
              }}
            >
              {DEFAULT_TITLES[k]}
            </Button>
          ))}
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              onAddedCustom(`custom:${addCustom("")}`);
              setOpen(false);
            }}
          >
            Custom section (your own title and text)
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button variant="ghost" className="w-full" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden /> Add a section
        </Button>
      )}
    </div>
  );
}

export function SectionList({ hints }: { hints: Hint[] }) {
  const order = useResumeStore((s) => s.resume.meta.layout.order);
  const resume = useResumeStore((s) => s.resume);
  const move = useResumeStore((s) => s.moveSection);
  const [newCustom, setNewCustom] = useState<SectionKey | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <SortableList ids={order} onMove={move}>
        {order.map((k) => (
          <SortableItem key={k} id={k} label={`${sectionTitle(resume, k)} section`}>
            {(handle) => (
              <SectionCard
                k={k}
                handle={handle}
                autoEdit={k === newCustom}
                hints={hints.filter((h) => h.section === k)}
              />
            )}
          </SortableItem>
        ))}
      </SortableList>
      <AddSection onAddedCustom={setNewCustom} />
    </div>
  );
}
