import { useId, useState } from "react";
import { Check, X } from "lucide-react";
import { formatDuration } from "../../utils/timeFormatter";
import { DEFAULT_POINTS, MAX_POINTS_PER_ANSWER, parsePoints } from "./quizOrder";
import type { QuestionItem, SubmissionItem } from "./types";

type Filter = "all" | "pending" | "correct" | "incorrect";

type Props = {
  /** Remount (key) per question, so the points start from that question's. */
  question: QuestionItem;
  /** This question's answers, oldest first. */
  answers: SubmissionItem[];
  onGrade: (answer: SubmissionItem, isCorrect: boolean, points: number) => Promise<boolean>;
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "To mark" },
  { id: "all", label: "All" },
  { id: "correct", label: "Correct" },
  { id: "incorrect", label: "Wrong" },
];

const matches = (answer: SubmissionItem, filter: Filter) =>
  filter === "all" ||
  (filter === "pending" && answer.isCorrect === null) ||
  (filter === "correct" && answer.isCorrect === true) ||
  (filter === "incorrect" && answer.isCorrect === false);

/** Marks one question's answers right or wrong. A table on wide screens, cards on phones. */
export default function GradingPanel({ question, answers, onGrade }: Props) {
  const id = useId();
  const [filter, setFilter] = useState<Filter>("all");
  const [pointsText, setPointsText] = useState(String(question.points ?? DEFAULT_POINTS));
  const [busyId, setBusyId] = useState<string | null>(null);
  const points = parsePoints(pointsText);

  const counts = Object.fromEntries(
    FILTERS.map(({ id: f }) => [f, answers.filter((a) => matches(a, f)).length])
  ) as Record<Filter, number>;
  const shown = answers.filter((a) => matches(a, filter));

  const grade = async (answer: SubmissionItem, isCorrect: boolean) => {
    // A wrong answer scores 0 whatever is typed; a right one needs valid points.
    if (busyId || (isCorrect && points === null)) return;
    setBusyId(answer._id);
    try {
      await onGrade(answer, isCorrect, isCorrect ? (points ?? 0) : 0);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby={`${id}-title`} className="overflow-hidden rounded-md border border-stone-200 bg-white">
      <div className="space-y-3 border-b border-stone-200 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id={`${id}-title`} className="font-display text-lg text-stone-900">
            Answers
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <label htmlFor={`${id}-points`} className="text-sm font-semibold text-stone-700">
              Points for a correct answer
            </label>
            <input
              id={`${id}-points`}
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_POINTS_PER_ANSWER}
              step={1}
              value={pointsText}
              onChange={(e) => setPointsText(e.target.value)}
              aria-invalid={points === null}
              aria-describedby={points === null ? `${id}-points-error` : undefined}
              className="min-h-11 w-20 rounded-sm border border-field px-2.5 text-base font-semibold text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden sm:text-sm"
            />
          </div>
        </div>
        {points === null && (
          <p id={`${id}-points-error`} className="text-right text-sm font-semibold text-laal-700">
            Enter whole points from 0 to {MAX_POINTS_PER_ANSWER}.
          </p>
        )}
        <div role="group" aria-label="Show answers" className="flex flex-wrap gap-1.5">
          {FILTERS.map(({ id: f, label }) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`min-h-10 rounded-sm border px-3 text-sm font-semibold transition cursor-pointer ${
                filter === f
                  ? "border-laal-600 bg-laal-600 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:border-laal-300 hover:text-laal-700"
              }`}
            >
              {label} <span className="tabular-nums">{counts[f]}</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-stone-600">
          {answers.length === 0
            ? question.status === "open"
              ? "No answers yet. They appear here as players send them."
              : "Nobody answered this question."
            : filter === "pending"
              ? "Every answer is marked."
              : "No answers here."}
        </p>
      ) : (
        <ul className="max-h-[32rem] divide-y divide-stone-100 overflow-y-auto">
          {shown.map((answer) => {
            const busy = busyId !== null;
            return (
              <li
                key={answer._id}
                className={`grid gap-3 px-4 py-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:items-center ${
                  answer.isCorrect === true ? "bg-emerald-50/60" : answer.isCorrect === false ? "bg-laal-50" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900 wrap-break-word">{answer.userId.name}</p>
                  <p className="text-xs text-stone-600">
                    {typeof answer.timeTaken === "number" && <>Sent in {formatDuration(answer.timeTaken)}</>}
                  </p>
                </div>
                <p className="whitespace-pre-line text-base leading-relaxed text-stone-900 wrap-break-word sm:text-sm">
                  {answer.answerText}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => grade(answer, false)}
                    disabled={busy}
                    aria-pressed={answer.isCorrect === false}
                    aria-label={`Mark ${answer.userId.name}'s answer wrong`}
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-sm border px-3 text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed sm:flex-none ${
                      answer.isCorrect === false
                        ? "border-laal-300 bg-laal-100 text-laal-800"
                        : "border-stone-200 bg-white text-stone-700 hover:border-laal-200 hover:text-laal-700"
                    }`}
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                    Wrong
                  </button>
                  <button
                    type="button"
                    onClick={() => grade(answer, true)}
                    disabled={busy || points === null}
                    aria-pressed={answer.isCorrect === true}
                    aria-label={`Mark ${answer.userId.name}'s answer correct${points === null ? "" : `, ${points} points`}`}
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-sm border px-3 text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed sm:flex-none ${
                      points === null ? "opacity-40" : ""
                    } ${
                      answer.isCorrect === true
                        ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                        : "border-stone-200 bg-white text-stone-700 hover:border-emerald-200 hover:text-emerald-700"
                    }`}
                  >
                    <Check aria-hidden="true" className="h-4 w-4" />
                    {answer.isCorrect === true ? `Correct, ${answer.pointsAwarded}` : "Correct"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
