import { AlertTriangle, CheckCircle, Info, XCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// ─── Toast Types ────────────────────────────────────────────────────────────

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

// ─── Toast Container ─────────────────────────────────────────────────────────

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

/** How long a message stays up, not counting time paused under the pointer or focus. */
const SHOW_MS = 4500;

const toastStyles: Record<
  ToastType,
  { bg: string; icon: React.ReactNode; border: string; spoken?: string }
> = {
  success: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />,
  },
  error: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    icon: <XCircle className="w-4 h-4 text-rose-600 shrink-0" />,
    spoken: "Error:",
  },
  warning: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
    spoken: "Warning:",
  },
  info: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <Info className="w-4 h-4 text-blue-600 shrink-0" />,
  },
};

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const style = toastStyles[toast.type];
  // Held open while the mouse is over it or focus is inside, so it doesn't
  // vanish while being read or while its close button is focused.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remainingMs = useRef(SHOW_MS);

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => onDismiss(toast.id), remainingMs.current);
    return () => {
      clearTimeout(timer);
      remainingMs.current -= Date.now() - startedAt;
    };
  }, [paused, toast.id, onDismiss]);

  return (
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className={`flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-lg shadow-black/5 text-sm font-semibold text-gray-800 max-w-sm w-full animate-slide-in ${style.bg} ${style.border}`}
    >
      {style.icon}
      <span className="flex-1 leading-snug">
        {/* The icon shows the kind of message; this says it. */}
        {style.spoken && <span className="sr-only">{style.spoken} </span>}
        {toast.message}
      </span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-my-2 -mr-2 grid h-10 w-10 place-items-center rounded-lg hover:bg-black/5 text-gray-500 hover:text-gray-700 transition cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  // Always on the page, even when empty: screen readers only announce what
  // is added to a live region that was already there.
  return (
    <div
      aria-live="polite"
      // left-4 on phones keeps long messages off the left edge of the screen.
      className="fixed top-4 right-4 left-4 sm:left-auto z-[9999] flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}
