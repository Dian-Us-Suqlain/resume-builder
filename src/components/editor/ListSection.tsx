"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { useResumeStore } from "@/lib/resume/store";
import { isPresent } from "@/lib/resume/dates";
import type { ListKey } from "@/lib/resume/schema";
import { linesToList } from "@/lib/text/format";
import { undoAction, useToast } from "@/lib/toast";
import type { Hint } from "@/lib/checks";
import {
  Button,
  Checkbox,
  IconButton,
  ListField,
  TextArea,
  TextField,
} from "@/components/ui/fields";
import { ADD_LABELS, LIST_FIELDS, entryLabel, type FieldDef } from "./fields-config";
import { SortableItem, SortableList } from "./Sortable";
import { HintList } from "./Hints";

type Item = { id: string } & Record<string, unknown>;

const commaParse = (t: string) =>
  t
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const commaFormat = (v: string[]) => v.join(", ");
const linesFormat = (v: string[]) => v.join("\n");

function hasContent(item: Item) {
  return Object.entries(item).some(
    ([k, v]) => k !== "id" && (Array.isArray(v) ? v.length > 0 : !!String(v).trim()),
  );
}

function Field({
  def,
  item,
  onChange,
  inputRef,
}: {
  def: FieldDef;
  item: Item;
  onChange: (patch: Record<string, unknown>) => void;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const value = item[def.name];
  const cls = def.half ? "sm:col-span-1" : "sm:col-span-2";
  switch (def.kind) {
    case "text":
      return (
        <TextField
          className={cls}
          label={def.label}
          hint={def.hint}
          placeholder={def.placeholder}
          value={String(value ?? "")}
          onChange={(v) => onChange({ [def.name]: v })}
          inputRef={inputRef}
        />
      );
    case "start":
      return (
        <TextField
          className={cls}
          label={def.label}
          hint="e.g. 2021-03 or Mar 2021"
          value={String(value ?? "")}
          onChange={(v) => onChange({ [def.name]: v })}
          inputRef={inputRef}
        />
      );
    case "end": {
      const current = isPresent(String(value ?? ""));
      return (
        <div className={clsx(cls, "flex flex-col gap-1")}>
          {current ? (
            <div>
              <span className="mb-1 block text-sm font-medium text-slate-700">{def.label}</span>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[15px] text-slate-600">
                Present
              </div>
            </div>
          ) : (
            <TextField
              label={def.label}
              hint="leave empty if unknown"
              value={String(value ?? "")}
              onChange={(v) => onChange({ [def.name]: v })}
            />
          )}
          <Checkbox
            label="I'm still here"
            checked={current}
            onChange={(on) => onChange({ [def.name]: on ? "Present" : "" })}
          />
        </div>
      );
    }
    case "textarea":
      return (
        <TextArea
          className="sm:col-span-2"
          label={def.label}
          hint={def.hint}
          placeholder={def.placeholder}
          value={String(value ?? "")}
          onChange={(v) => onChange({ [def.name]: v })}
          rows={2}
        />
      );
    case "lines":
      return (
        <ListField
          className="sm:col-span-2"
          label={def.label}
          hint={def.hint}
          placeholder={def.placeholder}
          value={(value as string[]) ?? []}
          onChange={(v) => onChange({ [def.name]: v })}
          parse={linesToList}
          format={linesFormat}
        />
      );
    case "comma":
      return (
        <ListField
          className="sm:col-span-2"
          multiline={false}
          label={def.label}
          hint={def.hint}
          placeholder={def.placeholder}
          value={(value as string[]) ?? []}
          onChange={(v) => onChange({ [def.name]: v })}
          parse={commaParse}
          format={commaFormat}
        />
      );
  }
}

function EntryCard({
  sectionKey,
  item,
  handle,
  autoFocus,
  hints,
}: {
  sectionKey: ListKey;
  item: Item;
  handle: React.ReactNode;
  autoFocus: boolean;
  hints: Hint[];
}) {
  const [open, setOpen] = useState(() => autoFocus || !hasContent(item));
  const firstInput = useRef<HTMLInputElement>(null);
  const update = useResumeStore((s) => s.updateItem);
  const remove = useResumeStore((s) => s.removeItem);
  const duplicate = useResumeStore((s) => s.duplicateItem);
  const toast = useToast((s) => s.show);
  const label = entryLabel(sectionKey, item) || "New entry";

  useEffect(() => {
    if (autoFocus) firstInput.current?.focus();
  }, [autoFocus]);

  return (
    <div
      className="rounded-lg border border-slate-200 bg-white"
      data-testid={`entry-${sectionKey}`}
    >
      <div className="flex items-center gap-1 px-1.5 py-1">
        {handle}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex min-h-8 flex-1 items-center gap-2 rounded px-1 text-left text-[15px] font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <ChevronDown
            className={clsx(
              "h-4 w-4 shrink-0 text-slate-400 transition-transform",
              !open && "-rotate-90",
            )}
            aria-hidden
          />
          <span className={clsx("truncate", !entryLabel(sectionKey, item) && "text-slate-400")}>
            {label}
          </span>
          {hints.some((h) => h.level === "warn") ? (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
              aria-label="has a suggestion"
            />
          ) : null}
        </button>
        <IconButton label={`Duplicate ${label}`} onClick={() => duplicate(sectionKey, item.id)}>
          <Copy className="h-4 w-4" aria-hidden />
        </IconButton>
        <IconButton
          label={`Delete ${label}`}
          onClick={() => {
            remove(sectionKey, item.id);
            toast({ message: `Deleted "${label}"`, ...undoAction() });
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </IconButton>
      </div>
      {open ? (
        <div className="border-t border-slate-100 p-3">
          <HintList hints={hints} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {LIST_FIELDS[sectionKey].map((def, i) => (
              <Field
                key={def.name}
                def={def}
                item={item}
                inputRef={i === 0 ? firstInput : undefined}
                onChange={(patch) => update(sectionKey, item.id, patch as never)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ListSection({ sectionKey, hints }: { sectionKey: ListKey; hints: Hint[] }) {
  const items = useResumeStore((s) => s.resume[sectionKey]) as Item[];
  const add = useResumeStore((s) => s.addItem);
  const move = useResumeStore((s) => s.moveItem);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 ? <p className="text-sm text-slate-500">Nothing here yet.</p> : null}
      <SortableList ids={items.map((i) => i.id)} onMove={(a, b) => move(sectionKey, a, b)}>
        {items.map((item) => (
          <SortableItem key={item.id} id={item.id} label={entryLabel(sectionKey, item) || "entry"}>
            {(handle) => (
              <EntryCard
                sectionKey={sectionKey}
                item={item}
                handle={handle}
                autoFocus={item.id === justAdded}
                hints={hints.filter((h) => h.entryId === item.id)}
              />
            )}
          </SortableItem>
        ))}
      </SortableList>
      <div>
        <Button size="sm" onClick={() => setJustAdded(add(sectionKey))}>
          <Plus className="h-4 w-4" aria-hidden /> {ADD_LABELS[sectionKey]}
        </Button>
      </div>
    </div>
  );
}
