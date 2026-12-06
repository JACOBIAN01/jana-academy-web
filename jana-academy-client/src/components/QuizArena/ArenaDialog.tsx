import { useId, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { useDialog } from "../UI/useDialog";

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Gets focus on open; the dialog itself by default. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Tailwind max-width class. */
  width?: string;
};

/** A pop-up over the page. Render it only while it's open. */
export default function ArenaDialog({ title, onClose, children, initialFocus, width = "max-w-md" }: Props) {
  const id = useId();
  const { ref, dialogProps } = useDialog(true, onClose, { initialFocus });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        ref={ref}
        {...dialogProps}
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-md border border-stone-200 bg-white p-5 shadow-xl outline-none sm:p-6 ${width}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-sm text-stone-500 transition hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
        <h3 id={`${id}-title`} className="pr-10 font-display text-xl text-stone-900">
          {title}
        </h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
