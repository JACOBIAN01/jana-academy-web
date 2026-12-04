import { useEffect, useRef, useState, type RefObject } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

// Open dialogs, newest last. Only the top one answers Escape and Tab, so a
// confirm box opened from an editor closes on its own.
const openDialogs: HTMLElement[] = [];

function focusableIn(dialog: HTMLElement) {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0
  );
}

type Options = {
  /** Gets focus on open. Defaults to the dialog itself, so phones don't pop up the keyboard. */
  initialFocus?: RefObject<HTMLElement | null>;
};

/**
 * Makes a pop-up behave as a dialog: screen readers are told it's a dialog,
 * focus moves into it and stays there while it's open, Escape closes it, and
 * focus goes back to what opened it.
 *
 * Spread `dialogProps` on the dialog's box, pass `ref` as its ref, and name
 * it with aria-labelledby pointing at its heading.
 */
export function useDialog(open: boolean, onClose: () => void, { initialFocus }: Options = {}) {
  // A callback ref, so the effect below runs once the box is on the page.
  const [dialog, ref] = useState<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRef = useRef(initialFocus);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open || !dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openDialogs.push(dialog);
    (initialFocusRef.current?.current ?? dialog).focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== dialog) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      // Wrap around instead of tabbing out to the page behind.
      const items = focusableIn(dialog);
      if (items.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const onControl = active !== dialog && dialog.contains(active);
      if (e.shiftKey && (!onControl || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active !== dialog && (!onControl || active === last)) {
        // From the dialog box itself, Tab already lands on its first control.
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      openDialogs.splice(openDialogs.indexOf(dialog), 1);
      if (opener?.isConnected) opener.focus();
    };
  }, [open, dialog]);

  return {
    ref,
    dialogProps: { role: "dialog", "aria-modal": true, tabIndex: -1 } as const,
  };
}
