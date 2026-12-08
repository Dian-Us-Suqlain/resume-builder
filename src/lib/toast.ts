import { create } from "zustand";
import { useResumeStore } from "@/lib/resume/store";

export type Toast = {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  /** For Undo toasts: the history length right after the action. Any later change hides Undo,
   *  so it can never undo something other than what the message names. */
  undoMark?: number;
};

export const useToast = create<{
  toasts: Toast[];
  show: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}>((set, get) => ({
  toasts: [],
  show: (t) => {
    const id = Date.now() + Math.random();
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), 6000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));

/** Undo for the action that was just applied; call right after it. */
export function undoAction(): Pick<Toast, "action" | "undoMark"> {
  const mark = useResumeStore.getState().past.length;
  return {
    undoMark: mark,
    action: {
      label: "Undo",
      run: () => {
        const s = useResumeStore.getState();
        if (s.past.length === mark) s.undo();
      },
    },
  };
}
