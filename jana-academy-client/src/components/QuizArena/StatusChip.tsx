import type { QuestionStatus } from "./types";
import { STATUS_LABELS } from "./quizOrder";

const STYLES: Record<QuestionStatus, string> = {
  draft: "border-stone-200 bg-stone-50 text-stone-700",
  open: "border-emerald-200 bg-emerald-50 text-emerald-800",
  closed: "border-amber-200 bg-amber-50 text-amber-800",
  revealed: "border-zari-300 bg-zari-50 text-zari-800",
};

/** Where a question is in the quiz loop. */
export default function StatusChip({ status }: { status: QuestionStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-semibold ${STYLES[status]}`}>
      {status === "open" && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
      {STATUS_LABELS[status]}
    </span>
  );
}
