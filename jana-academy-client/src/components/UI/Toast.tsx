import { AlertTriangle, CheckCircle, Info, XCircle, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";

// ─── Toast Types ────────────────────────────────────────────────────────────

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  /** Shown in place of the type's own icon, to say what happened. */
  icon?: LucideIcon;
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
  { bg: string; icon: LucideIcon; iconColor: string; border: string; spoken?: string }
> = {
  success: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: CheckCircle,
    iconColor: "text-emerald-600",
  },
  error: {
    bg: "bg-laal-50",
    border: "border-laal-200",
    icon: XCircle,
    iconColor: "text-laal-600",
    spoken: "Error:",
  },
  warning: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
    spoken: "Warning:",
  },
  info: {
    bg: "bg-stone-50",
    border: "border-stone-300",
    icon: Info,
    iconColor: "text-stone-600",
  },
};

type ToastItemProps = {
  toast: Toast;
  /** Closes it when its time is up. */
  onDismiss: (id: string) => void;
  /** Closes it from its close button. */
  onClose: (id: string, e: React.MouseEvent<HTMLButtonElement>) => void;
};

function ToastItem({ toast, onDismiss, onClose }: ToastItemProps) {
  const style = toastStyles[toast.type];
  const Icon = toast.icon ?? style.icon;
  // Held open while the mouse is over it or focus is inside, so it doesn't
  // vanish while being read or while its close button is focused.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remainingMs = useRef(SHOW_MS);
  // False while it slides out. It is then inert, so it can't be clicked or
  // focused, and drops data-toast, so closing another message never sends
  // focus to it.
  const isPresent = useIsPresent();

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
      data-toast={isPresent ? "" : undefined}
      inert={!isPresent}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className={`flex items-start gap-3 px-4 py-3 rounded-md border shadow-lg text-sm font-semibold text-stone-800 max-w-sm w-full ${style.bg} ${style.border}`}
    >
      <Icon aria-hidden="true" className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconColor}`} />
      <span className="flex-1 leading-snug">
        {/* The icon shows the kind of message; this says it. */}
        {style.spoken && <span className="sr-only">{style.spoken} </span>}
        {toast.message}
      </span>
      <button
        type="button"
        onClick={(e) => onClose(toast.id, e)}
        aria-label="Dismiss notification"
        className="-my-2 -mr-2 grid h-10 w-10 place-items-center rounded-sm hover:bg-black/5 text-stone-500 hover:text-stone-700 transition cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

/** Input types that don't bring up a keyboard when focused. */
const NON_TEXT_INPUTS = new Set(["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"]);

/** Whether focusing the element opens the on-screen keyboard on a phone. */
function isTextEntry(el: HTMLElement) {
  if (el instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(el.type);
  return el instanceof HTMLTextAreaElement || el.isContentEditable;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Where focus was before it moved into the messages.
  const returnFocusTo = useRef<HTMLElement | null>(null);

  // Closing a message whose close button has focus would drop focus to the
  // top of the page. From the keyboard (detail 0), focus moves to the next
  // message's close button, or back to where it was. A tap or click that left
  // focus on the button (screen-reader taps look like clicks) only sends it
  // back, without scrolling, so the next message isn't held open by focus.
  // Where a click doesn't focus the button (Safari), focus is left alone.
  const handleClose = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const fromKeyboard = e.detail === 0;
    if (fromKeyboard || e.currentTarget === document.activeElement) {
      let next: HTMLButtonElement | undefined;
      if (fromKeyboard) {
        // Skips messages already on their way out.
        const buttons = [...(containerRef.current?.querySelectorAll<HTMLButtonElement>("[data-toast] button") ?? [])];
        const i = buttons.indexOf(e.currentTarget);
        next = buttons[i + 1] ?? buttons[i - 1];
      }
      let back = returnFocusTo.current?.isConnected ? returnFocusTo.current : null;
      // Refocusing a text box after a tap would pop the phone keyboard back up.
      if (!fromKeyboard && back && isTextEntry(back)) back = null;
      (next ?? back)?.focus({ preventScroll: !fromKeyboard });
    }
    onDismiss(id);
  };

  // Always on the page, even when empty: screen readers only announce what
  // is added to a live region that was already there.
  return (
    <div
      ref={containerRef}
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          returnFocusTo.current = e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null;
        }
      }}
      aria-live="polite"
      // left-4 on phones keeps long messages off the left edge of the screen.
      className="fixed top-4 right-4 left-4 sm:left-auto z-[9999] flex flex-col gap-2 pointer-events-none"
    >
      {/* Messages slide in from the right and slide back out; the ones left
          close the gap. */}
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="pointer-events-auto"
          >
            <ToastItem toast={t} onDismiss={onDismiss} onClose={handleClose} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
