"use client";
import { AlertTriangle, Info } from "lucide-react";
import clsx from "clsx";
import type { Hint } from "@/lib/checks";

export function HintList({ hints, className }: { hints: Hint[]; className?: string }) {
  if (!hints.length) return null;
  return (
    <ul className={clsx("mb-3 flex flex-col gap-1.5", className)}>
      {hints.map((h) => (
        <li
          key={h.id}
          className={clsx(
            "flex items-start gap-2 rounded-md px-2.5 py-1.5 text-sm",
            h.level === "warn" ? "bg-amber-50 text-amber-900" : "bg-sky-50 text-sky-900",
          )}
        >
          {h.level === "warn" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-label="Warning" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-label="Tip" />
          )}
          <span>{h.message}</span>
        </li>
      ))}
    </ul>
  );
}
