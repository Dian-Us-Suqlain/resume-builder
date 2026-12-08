"use client";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";
import { checkResume } from "@/lib/checks";
import { undoAction, useToast } from "@/lib/toast";
import { resumeHasContent } from "@/lib/resume/schema";
import { SAMPLES } from "@/fixtures/samples";
import { PersonalCard } from "@/components/editor/PersonalCard";
import { SectionList } from "@/components/editor/SectionList";
import { DesignPanel } from "@/components/editor/DesignPanel";
import { HintList } from "@/components/editor/Hints";
import { DownloadButton, TopBar } from "./TopBar";
import { FitStatus, Preview } from "./Preview";
import { Toasts } from "./Toasts";

/** Reads the saved resume after the first render, then applies #sample / #new from the landing page. */
function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve(useResumeStore.persist.rehydrate()).then(() => {
      if (cancelled) return;
      const hash = window.location.hash;
      const { load, reset, resume } = useResumeStore.getState();
      const toast = useToast.getState().show;
      if (hash === "#sample") {
        load(SAMPLES.junior);
        toast({ message: "Sample loaded: edit anything.", ...undoAction() });
      } else if (hash === "#new" && resumeHasContent(resume)) {
        reset();
        toast({ message: "Started a new resume.", ...undoAction() });
      }
      if (hash) history.replaceState(null, "", window.location.pathname);
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return hydrated;
}

function Tabs<T extends string>({
  value,
  onChange,
  tabs,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={clsx("inline-flex rounded-lg bg-slate-200/70 p-1", className)}
    >
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "rounded-md px-4 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600",
            value === t.value
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Builder() {
  const hydrated = useHydrated();
  const resume = useResumeStore((s) => s.resume);
  const hints = useMemo(() => checkResume(resume), [resume]);
  const [pane, setPane] = useState<"content" | "design">("content");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden /> Loading your resume…
      </div>
    );
  }

  const general = hints.filter(
    (h) =>
      !h.section && !["name", "email", "email-format", "phone", "photo-missing"].includes(h.id),
  );
  const personal = hints.filter((h) =>
    ["name", "email", "email-format", "phone", "photo-missing"].includes(h.id),
  );

  return (
    <div className="min-h-dvh bg-slate-100">
      <TopBar />
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 lg:grid-cols-[minmax(420px,1fr)_minmax(480px,1.05fr)]">
        <main
          className={clsx(
            "p-3 pb-28 sm:p-4 lg:pb-8",
            mobileView === "preview" && "hidden lg:block",
          )}
        >
          <h1 className="sr-only">Edit your resume</h1>
          <Tabs
            label="Editor"
            value={pane}
            onChange={setPane}
            className="mb-4"
            tabs={[
              { value: "content", label: "Content" },
              { value: "design", label: "Design" },
            ]}
          />
          {pane === "content" ? (
            <div className="flex flex-col gap-3">
              <HintList hints={general} />
              <section
                aria-label="Personal details"
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
              >
                <h2 className="mb-3 font-semibold text-slate-900">Personal details</h2>
                <PersonalCard hints={personal} />
              </section>
              <SectionList hints={hints} />
            </div>
          ) : (
            <section
              aria-label="Design"
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <DesignPanel />
            </section>
          )}
        </main>
        <aside
          aria-label="Preview"
          className={clsx(
            "border-slate-200 bg-slate-200/60 p-3 pb-28 sm:p-6 lg:sticky lg:top-14 lg:block lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:border-l lg:pb-8",
            mobileView === "edit" && "hidden",
          )}
        >
          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <h2 className="font-semibold text-slate-800">Preview</h2>
            <FitStatus />
          </div>
          <div className="mx-auto max-w-[820px]">
            <Preview />
          </div>
        </aside>
      </div>

      {/* Phone: switch between editing and preview; Download always at hand. */}
      <nav
        aria-label="Switch view"
        className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur lg:hidden"
      >
        <Tabs
          label="View"
          value={mobileView}
          onChange={setMobileView}
          tabs={[
            { value: "edit", label: "Edit" },
            { value: "preview", label: "Preview" },
          ]}
        />
        <DownloadButton />
      </nav>
      <Toasts />
    </div>
  );
}
