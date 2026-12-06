import { CheckCircle2, Hourglass, XCircle } from "lucide-react";
import type { MyAnswer } from "./types";

/** How a player's answer was marked, once marks are shown. */
export default function AnswerResult({ answer }: { answer: MyAnswer | undefined }) {
  if (!answer) {
    return <p className="text-sm font-semibold text-stone-600">You didn't answer this one.</p>;
  }
  if (answer.isCorrect === true) {
    return (
      <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
        <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
        Correct! +{answer.pointsAwarded} points
      </p>
    );
  }
  if (answer.isCorrect === false) {
    return (
      <p className="flex items-center gap-2 text-sm font-bold text-laal-700">
        <XCircle aria-hidden="true" className="h-5 w-5 shrink-0" />
        Not this time.
      </p>
    );
  }
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
      <Hourglass aria-hidden="true" className="h-5 w-5 shrink-0" />
      Your answer hasn't been marked yet. Your result appears here when it is.
    </p>
  );
}
