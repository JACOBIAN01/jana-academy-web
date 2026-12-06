import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";
import { formatDuration, formatIndianTime } from "../../utils/timeFormatter";
import type { SessionItem } from "./QuizArenaSidebar";
import type { QuestionItem } from "./ActiveQuestionCard";

export type SubmissionItem = {
  _id: string;
  questionId?: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  timeTaken?: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    photoURL?: string;
    points?: number;
  };
};

/** The most a correct answer can score; the server enforces the same limit. */
const MAX_POINTS_PER_ANSWER = 100;

/** The points typed for a correct answer, or null unless a whole number in range. */
function parsePoints(text: string): number | null {
  const points = Number(text);
  return text.trim() !== "" && Number.isInteger(points) && points >= 0 && points <= MAX_POINTS_PER_ANSWER
    ? points
    : null;
}

interface GradingPanelProps {
  session: SessionItem | null;
  question: QuestionItem | null;
  submissions: SubmissionItem[];
  filter: "all" | "pending" | "correct" | "incorrect";
  /** Points for a correct answer, as typed. Kept by the page so it survives tab switches. */
  pointsText: string;
  onPointsTextChange: (text: string) => void;
  onGradeAnswer: (answerId: string, isCorrect: boolean, points: number) => Promise<void>;
}

export default function GradingPanel({
  session,
  question,
  submissions,
  filter,
  pointsText,
  onPointsTextChange,
  onGradeAnswer,
}: GradingPanelProps) {
  const pointsId = useId();
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const points = parsePoints(pointsText);

  if (!session || !question) return null;

  // Filter submissions (for the selected question)
  const filteredSubmissions = submissions.filter((sub) => {
    if (filter === "pending") return sub.isCorrect === null;
    if (filter === "correct") return sub.isCorrect === true;
    if (filter === "incorrect") return sub.isCorrect === false;
    return true;
  });

  const handleGrade = async (answerId: string, isCorrect: boolean) => {
    // A wrong answer scores 0 whatever is typed; a right one needs valid points.
    if (isCorrect && points === null) return;
    setIsSubmitting(answerId);
    try {
      await onGradeAnswer(answerId, isCorrect, isCorrect ? (points ?? 0) : 0);
    } finally {
      setIsSubmitting(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Applies to answers marked correct from now on; marking one again changes its points. */}
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        <label htmlFor={pointsId} className="text-sm font-semibold text-stone-700">
          Points for a correct answer
        </label>
        <input
          id={pointsId}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_POINTS_PER_ANSWER}
          step={1}
          value={pointsText}
          onChange={(e) => onPointsTextChange(e.target.value)}
          aria-invalid={points === null}
          aria-describedby={points === null ? `${pointsId}-error` : undefined}
          className="w-20 min-h-11 rounded-sm border border-field px-2.5 text-base sm:text-sm text-stone-800 font-semibold focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden"
        />
        {points === null && (
          <p id={`${pointsId}-error`} className="basis-full text-right text-sm font-semibold text-laal-700">
            Enter whole points from 0 to {MAX_POINTS_PER_ANSWER}.
          </p>
        )}
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-stone-200 rounded-md overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_2fr_auto_auto] gap-0 border-b border-stone-200 bg-stone-50/60 px-4 py-2.5">
          <span className="text-sm font-semibold text-stone-500">Student</span>
          <span className="text-sm font-semibold text-stone-500">Answer</span>
          <span className="text-sm font-semibold text-stone-500 text-center px-3">Time</span>
          <span className="text-sm font-semibold text-stone-500 text-right">Grade</span>
        </div>

        {/* Scrollable rows */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-stone-200">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-10 text-sm font-semibold text-stone-500">
              No submissions match the selected filter.
            </div>
          ) : (
            // New answers open out into the list and graded ones fold away
            // (under the Pending filter). Switching filters swaps the list
            // at once.
            <AnimatePresence key={filter} initial={false}>
              {filteredSubmissions.map((sub) => (
                <motion.div
                  key={sub._id}
                  initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div
                    className={`grid grid-cols-[1fr_2fr_auto_auto] gap-0 items-center px-4 py-3 transition-colors ${
                      sub.isCorrect === true
                        ? "bg-emerald-50/30"
                        : sub.isCorrect === false
                        ? "bg-laal-50"
                        : "hover:bg-stone-50/60"
                    }`}
                  >
                    {/* Student */}
                    <div className="min-w-0 pr-3">
                      <span className="text-xs font-bold text-stone-800 block truncate">{sub.userId.name}</span>
                      <span className="text-xs text-stone-500 block truncate">{sub.userId.email}</span>
                    </div>

                    {/* Answer */}
                    <div className="min-w-0 pr-3">
                      <p className="text-xs text-stone-700 font-medium line-clamp-2 leading-relaxed">{sub.answerText}</p>
                    </div>

                    {/* Submission time */}
                    <div className="text-center px-3 shrink-0">
                      <span className="text-xs text-stone-500 font-bold whitespace-nowrap">
                        {formatIndianTime(sub.createdAt)}
                      </span>
                      {typeof sub.timeTaken === "number" && (
                        <span className="text-xs text-stone-500 font-semibold whitespace-nowrap block">
                          in {formatDuration(sub.timeTaken)}
                        </span>
                      )}
                    </div>

                    {/* Grade actions */}
                    <div className="flex items-center gap-1.5 shrink-0 justify-end">
                      <button
                        onClick={() => handleGrade(sub._id, false)}
                        disabled={isSubmitting !== null}
                        title="Mark incorrect"
                        aria-label={`Mark ${sub.userId.name}'s answer incorrect`}
                        className={`w-10 h-10 rounded-sm flex items-center justify-center border transition cursor-pointer disabled:cursor-not-allowed ${
                          sub.isCorrect === false
                            ? "bg-laal-100 border-laal-300 text-laal-700"
                            : "border-stone-200 text-stone-500 hover:bg-laal-50 hover:border-laal-200 hover:text-laal-600"
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleGrade(sub._id, true)}
                        disabled={isSubmitting !== null || points === null}
                        title={points === null ? "Enter the points first" : `Mark correct (${points} points)`}
                        aria-label={`Mark ${sub.userId.name}'s answer correct${points === null ? "" : `, ${points} points`}`}
                        className={`w-10 h-10 rounded-sm flex items-center justify-center border transition cursor-pointer disabled:cursor-not-allowed ${
                          points === null ? "opacity-40" : ""
                        } ${
                          sub.isCorrect === true
                            ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                            : "border-stone-200 text-stone-500 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600"
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
