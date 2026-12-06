import type { ReactNode } from "react";

type Props = {
  number: number;
  total: number;
  points: number | null;
  questionText: string;
  /** Shown at the right of the top line, e.g. the question's status. */
  aside?: ReactNode;
};

/** A question, chalked on a school slate in its wooden frame. */
export default function QuestionSlate({ number, total, points, questionText, aside }: Props) {
  return (
    <div className="rounded-sm border-[6px] border-zari-600 bg-slate-board px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-semibold text-zari-200">
          Question {number} of {Math.max(total, number)}
          {points !== null && <span className="text-zari-300"> · {points} points</span>}
        </p>
        {aside}
      </div>
      <p className="mt-2 whitespace-pre-line font-display text-xl leading-relaxed text-stone-50 sm:text-2xl sm:leading-relaxed">
        {questionText}
      </p>
    </div>
  );
}
