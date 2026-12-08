"use client";
import { X } from "lucide-react";
import { useToast } from "@/lib/toast";
import { useResumeStore } from "@/lib/resume/store";

export function Toasts() {
  const { toasts, dismiss } = useToast();
  const historyLength = useResumeStore((s) => s.past.length);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg"
        >
          <span>{t.message}</span>
          {t.action && (t.undoMark === undefined || t.undoMark === historyLength) ? (
            <button
              type="button"
              className="font-semibold text-indigo-300 hover:text-indigo-200"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Dismiss"
            className="text-slate-400 hover:text-white"
            onClick={() => dismiss(t.id)}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
