"use client";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { hasSavedResume, useResumeStore } from "@/lib/resume/store";
import { MAX_IMPORT_BYTES, importResume } from "@/lib/resume/io";

const primary =
  "inline-flex h-12 items-center justify-center rounded-lg bg-indigo-600 px-6 text-base font-semibold text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";
const secondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-base font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

const noSubscribe = () => () => {};

export function LandingActions() {
  // localStorage only exists in the browser; the prerendered page assumes nothing is saved.
  const saved = useSyncExternalStore(noSubscribe, hasSavedResume, () => false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError("That file is too large to be a resume file.");
      return;
    }
    const result = importResume(await file.text());
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await useResumeStore.persist.rehydrate();
    useResumeStore.getState().load(result.resume);
    router.push("/builder");
  };

  return (
    <div className="flex flex-col items-center gap-3 sm:items-start">
      <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
        {saved ? (
          <>
            <Link href="/builder" className={primary}>
              Continue your resume
            </Link>
            <Link href="/builder#new" className={secondary}>
              Start a new one
            </Link>
          </>
        ) : (
          <>
            <Link href="/builder" className={primary}>
              Start building, it&apos;s free
            </Link>
            <Link href="/builder#sample" className={secondary}>
              Try with a sample
            </Link>
          </>
        )}
        <button type="button" className={secondary} onClick={() => fileRef.current?.click()}>
          <FileUp className="h-5 w-5" aria-hidden /> Import a file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Import a resume file"
          onChange={(e) => {
            void onImport(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <p className="text-sm text-slate-500">No sign-up. Your details stay in this browser.</p>
    </div>
  );
}
