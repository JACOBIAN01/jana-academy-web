import { Check } from "lucide-react";
import { optionLetter } from "./quizOrder";

type Props = {
  options: string[];
  /** Marks the correct option, when it may be shown. */
  correctOption?: number | null;
  /** How many picked each option, when it may be shown. */
  counts?: number[] | null;
  /** The viewer's own pick. */
  picked?: number | null;
};

/** A choice question's options, with the correct one, the picks and the viewer's own when known. */
export default function OptionList({ options, correctOption = null, counts = null, picked = null }: Props) {
  const total = counts ? counts.reduce((sum, n) => sum + n, 0) : 0;

  return (
    <ul className="space-y-2">
      {options.map((option, index) => {
        const isCorrect = correctOption === index;
        const count = counts?.[index] ?? 0;
        const share = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <li
            key={index}
            className={`relative overflow-hidden rounded-sm border px-3 py-2.5 ${
              isCorrect ? "border-emerald-600 bg-emerald-50" : "border-stone-200 bg-white"
            }`}
          >
            {counts && (
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 ${isCorrect ? "bg-emerald-100" : "bg-stone-100"}`}
                style={{ width: `${share}%` }}
              />
            )}
            <span className="relative flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base ${
                  isCorrect ? "bg-emerald-700 text-white" : "bg-stone-100 text-stone-700"
                }`}
              >
                {isCorrect ? <Check className="h-4 w-4" /> : optionLetter(index)}
              </span>
              <span className="min-w-0 flex-1 wrap-break-word text-stone-900">
                <span className="sr-only">Option {optionLetter(index)}: </span>
                {option}
                {isCorrect && <span className="sr-only"> (correct)</span>}
                {picked === index && (
                  <span className="ml-2 whitespace-nowrap rounded-sm bg-zari-100 px-1.5 py-0.5 text-xs font-semibold text-zari-800">
                    Your pick
                  </span>
                )}
              </span>
              {counts && (
                <span className="shrink-0 text-sm font-semibold tabular-nums text-stone-700">
                  {count}
                  <span className="sr-only"> {count === 1 ? "player" : "players"},</span>{" "}
                  <span className="font-normal text-stone-600">({share}%)</span>
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
