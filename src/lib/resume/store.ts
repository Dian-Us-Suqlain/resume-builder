/**
 * The one place the resume lives while editing. Autosaves to this browser's localStorage
 * (nothing is ever sent anywhere) and keeps an undo history so deletes are never final.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  emptyItem,
  emptyResume,
  newId,
  normalizeResume,
  resumeHasContent,
  type Basics,
  type ListItem,
  type ListKey,
  type Resume,
  type SectionKey,
  type Settings,
} from "./schema";

export const STORAGE_KEY = "resume-builder:v1";
const HISTORY_LIMIT = 50;
const COALESCE_MS = 1000;

type State = {
  resume: Resume;
  past: Resume[];
  future: Resume[];
  /** Typing in one field becomes a single undo step. */
  lastKey: string | null;
  lastAt: number;
};

type Actions = {
  setBasics: (patch: Partial<Omit<Basics, "location" | "profiles">>) => void;
  setLocation: (patch: Partial<Basics["location"]>) => void;
  addProfile: () => string;
  updateProfile: (id: string, patch: Partial<Basics["profiles"][number]>) => void;
  removeProfile: (id: string) => void;

  addItem: <K extends ListKey>(key: K) => string;
  updateItem: <K extends ListKey>(key: K, id: string, patch: Partial<ListItem<K>>) => void;
  removeItem: (key: ListKey, id: string) => void;
  duplicateItem: (key: ListKey, id: string) => string | null;
  moveItem: (key: ListKey, from: number, to: number) => void;

  addSection: (key: SectionKey) => void;
  addCustomSection: (title?: string) => string;
  updateCustomSection: (id: string, patch: { title?: string; content?: string }) => void;
  removeSection: (key: SectionKey) => void;
  setHidden: (key: SectionKey, hidden: boolean) => void;
  moveSection: (from: number, to: number) => void;
  renameSection: (key: SectionKey, title: string) => void;

  setSettings: (patch: Partial<Settings>) => void;
  load: (resume: Resume) => void;
  reset: () => void;
  undo: () => void;
  redo: () => void;
};

export type ResumeStore = State & Actions;

function move<T>(arr: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return arr;
  const next = arr.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

export const useResumeStore = create<ResumeStore>()(
  persist(
    (set, get) => {
      /** Applies a change and records undo history. */
      const commit = (fn: (r: Resume) => Resume, key: string | null = null) => {
        const { resume, past, lastKey, lastAt } = get();
        const next = fn(resume);
        if (next === resume) return;
        const now = Date.now();
        const coalesce = key !== null && key === lastKey && now - lastAt < COALESCE_MS;
        set({
          resume: next,
          past: coalesce ? past : [...past, resume].slice(-HISTORY_LIMIT),
          future: [],
          lastKey: key,
          lastAt: now,
        });
      };
      const updateList = <K extends ListKey>(
        r: Resume,
        key: K,
        fn: (items: Resume[K]) => Resume[K],
      ): Resume => ({
        ...r,
        [key]: fn(r[key]),
      });
      const withLayout = (r: Resume, patch: Partial<Resume["meta"]["layout"]>): Resume => ({
        ...r,
        meta: { ...r.meta, layout: { ...r.meta.layout, ...patch } },
      });

      return {
        resume: emptyResume(),
        past: [],
        future: [],
        lastKey: null,
        lastAt: 0,

        setBasics: (patch) =>
          commit(
            (r) => ({ ...r, basics: { ...r.basics, ...patch } }),
            `basics:${Object.keys(patch).join(",")}`,
          ),
        setLocation: (patch) =>
          commit(
            (r) => ({
              ...r,
              basics: { ...r.basics, location: { ...r.basics.location, ...patch } },
            }),
            "basics:location",
          ),
        addProfile: () => {
          const id = newId();
          commit((r) => ({
            ...r,
            basics: {
              ...r.basics,
              profiles: [...r.basics.profiles, { id, network: "", username: "", url: "" }],
            },
          }));
          return id;
        },
        updateProfile: (id, patch) =>
          commit(
            (r) => ({
              ...r,
              basics: {
                ...r.basics,
                profiles: r.basics.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)),
              },
            }),
            `profile:${id}`,
          ),
        removeProfile: (id) =>
          commit((r) => ({
            ...r,
            basics: { ...r.basics, profiles: r.basics.profiles.filter((p) => p.id !== id) },
          })),

        addItem: (key) => {
          const item = emptyItem(key);
          commit((r) => {
            const next = updateList(r, key, (items) => [...items, item] as Resume[typeof key]);
            return next.meta.layout.order.includes(key)
              ? next
              : withLayout(next, { order: [...next.meta.layout.order, key] });
          });
          return item.id;
        },
        updateItem: (key, id, patch) =>
          commit(
            (r) =>
              updateList(
                r,
                key,
                (items) =>
                  (items as ListItem<typeof key>[]).map((it) =>
                    it.id === id ? { ...it, ...patch } : it,
                  ) as Resume[typeof key],
              ),
            `item:${id}:${Object.keys(patch).join(",")}`,
          ),
        removeItem: (key, id) =>
          commit((r) =>
            updateList(
              r,
              key,
              (items) =>
                (items as { id: string }[]).filter((it) => it.id !== id) as Resume[typeof key],
            ),
          ),
        duplicateItem: (key, id) => {
          const items = get().resume[key] as { id: string }[];
          const idx = items.findIndex((it) => it.id === id);
          if (idx < 0) return null;
          const copy = { ...structuredClone(items[idx]), id: newId() };
          commit((r) =>
            updateList(r, key, (list) => {
              const next = (list as { id: string }[]).slice();
              next.splice(idx + 1, 0, copy);
              return next as Resume[typeof key];
            }),
          );
          return copy.id;
        },
        moveItem: (key, from, to) =>
          commit((r) => {
            const moved = move(r[key] as { id: string }[], from, to);
            return moved === r[key] ? r : updateList(r, key, () => moved as Resume[typeof key]);
          }),

        addSection: (key) =>
          commit((r) => {
            const hidden = r.meta.layout.hidden.filter((k) => k !== key);
            const order = r.meta.layout.order.includes(key)
              ? r.meta.layout.order
              : [...r.meta.layout.order, key];
            return withLayout(r, { order, hidden });
          }),
        addCustomSection: (title = "") => {
          const id = newId();
          commit((r) => ({
            ...r,
            meta: {
              ...r.meta,
              customSections: [...r.meta.customSections, { id, title, content: "" }],
              layout: { ...r.meta.layout, order: [...r.meta.layout.order, `custom:${id}`] },
            },
          }));
          return id;
        },
        updateCustomSection: (id, patch) =>
          commit(
            (r) => ({
              ...r,
              meta: {
                ...r.meta,
                customSections: r.meta.customSections.map((c) =>
                  c.id === id ? { ...c, ...patch } : c,
                ),
              },
            }),
            `custom:${id}:${Object.keys(patch).join(",")}`,
          ),
        removeSection: (key) =>
          commit((r) => {
            const layout = {
              order: r.meta.layout.order.filter((k) => k !== key),
              hidden: r.meta.layout.hidden.filter((k) => k !== key),
            };
            if (key.startsWith("custom:")) {
              const id = key.slice(7);
              const titles = { ...r.meta.layout.titles };
              delete titles[key];
              return {
                ...r,
                meta: {
                  ...r.meta,
                  customSections: r.meta.customSections.filter((c) => c.id !== id),
                  layout: { ...r.meta.layout, ...layout, titles },
                },
              };
            }
            // Built-in sections: the entries are kept, so adding the section back restores them.
            return withLayout(r, layout);
          }),
        setHidden: (key, hidden) =>
          commit((r) => {
            const set = new Set(r.meta.layout.hidden);
            if (hidden) set.add(key);
            else set.delete(key);
            return withLayout(r, { hidden: r.meta.layout.order.filter((k) => set.has(k)) });
          }),
        moveSection: (from, to) =>
          commit((r) => {
            const order = move(r.meta.layout.order, from, to);
            return order === r.meta.layout.order ? r : withLayout(r, { order });
          }),
        renameSection: (key, title) =>
          commit((r) => {
            const titles = { ...r.meta.layout.titles };
            if (title.trim()) titles[key] = title;
            else delete titles[key];
            return withLayout(r, { titles });
          }, `title:${key}`),

        setSettings: (patch) =>
          commit(
            (r) => ({ ...r, meta: { ...r.meta, settings: { ...r.meta.settings, ...patch } } }),
            `settings:${Object.keys(patch).join(",")}`,
          ),
        load: (resume) => commit(() => normalizeResume(structuredClone(resume))),
        reset: () => commit(() => emptyResume()),
        undo: () => {
          const { past, resume, future } = get();
          if (!past.length) return;
          set({
            resume: past[past.length - 1],
            past: past.slice(0, -1),
            future: [resume, ...future],
            lastKey: null,
          });
        },
        redo: () => {
          const { past, resume, future } = get();
          if (!future.length) return;
          set({
            resume: future[0],
            past: [...past, resume],
            future: future.slice(1),
            lastKey: null,
          });
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? (undefined as never) : window.localStorage,
      ),
      partialize: (s) => ({ resume: s.resume }),
      // Anything stored (older versions, hand-edited, or damaged) is repaired, never trusted.
      migrate: (persisted) => ({
        resume: normalizeResume((persisted as { resume?: unknown } | null)?.resume),
      }),
      merge: (persisted, current) => ({
        ...current,
        resume: normalizeResume(
          (persisted as { resume?: unknown } | null)?.resume ?? current.resume,
        ),
      }),
      // The page is prerendered; the saved resume is read after the first client render.
      skipHydration: true,
    },
  ),
);

/** True when this browser has a saved resume (used by the landing page). */
export function hasSavedResume(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    return resumeHasContent(normalizeResume(JSON.parse(raw)?.state?.resume));
  } catch {
    return false;
  }
}
