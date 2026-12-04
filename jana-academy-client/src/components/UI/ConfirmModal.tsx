import { useId, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useDialog } from "./useDialog";

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  onConfirm: () => void;
  onCancel: () => void;
}

const variantStyles = {
  danger: {
    icon: <AlertTriangle className="w-5 h-5 text-rose-600" />,
    iconBg: "bg-rose-50 border border-rose-100",
    confirmBtn: "bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-100",
  },
  warning: {
    icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
    iconBg: "bg-amber-50 border border-amber-100",
    confirmBtn: "bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-100",
  },
  info: {
    icon: <AlertTriangle className="w-5 h-5 text-blue-600" />,
    iconBg: "bg-blue-50 border border-blue-100",
    confirmBtn: "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100",
  },
};

export default function ConfirmModal({
  isOpen,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // The safe choice gets focus, so a stray Enter doesn't confirm.
  const { ref, dialogProps } = useDialog(isOpen, onCancel, { initialFocus: cancelRef });

  if (!isOpen) return null;

  const styles = variantStyles[variant];

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4"
      onClick={onCancel}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

      {/* Modal */}
      <div
        ref={ref}
        {...dialogProps}
        role="alertdialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-message`}
        className="relative bg-white rounded-3xl shadow-2xl shadow-black/10 border border-gray-100 w-full max-w-sm p-6 flex flex-col gap-4 animate-scale-in outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onCancel}
          aria-label="Close"
          className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Icon + Title */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${styles.iconBg}`}>
            {styles.icon}
          </div>
          <h3 id={`${id}-title`} className="text-base font-bold text-gray-900 leading-tight">{title}</h3>
        </div>

        {/* Message */}
        <p id={`${id}-message`} className="text-sm text-gray-600 font-medium leading-relaxed pl-0">{message}</p>

        {/* Actions */}
        <div className="flex gap-3 mt-1">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-2xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-2xl text-sm font-bold transition cursor-pointer ${styles.confirmBtn}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
