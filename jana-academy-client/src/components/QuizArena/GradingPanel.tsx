import { useState } from "react";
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

interface GradingPanelProps {
  session: SessionItem | null;
  question: QuestionItem | null;
  submissions: SubmissionItem[];
  filter: "all" | "pending" | "correct" | "incorrect";
  onGradeAnswer: (answerId: string, isCorrect: boolean, points: number) => Promise<void>;
}

export default function GradingPanel({
  session,
  question,
  submissions,
  filter,
  onGradeAnswer,
}: GradingPanelProps) {
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  if (!session || !question) return null;

  // Filter submissions (for the selected question)
  const filteredSubmissions = submissions.filter((sub) => {
    if (filter === "pending") return sub.isCorrect === null;
    if (filter === "correct") return sub.isCorrect === true;
    if (filter === "incorrect") return sub.isCorrect === false;
    return true;
  });

  const handleGrade = async (answerId: string, isCorrect: boolean) => {
    setIsSubmitting(answerId);
    try {
      await onGradeAnswer(answerId, isCorrect, 10);
    } finally {
      setIsSubmitting(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* Submissions Table */}
      <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_2fr_auto_auto] gap-0 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Student</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">Answer</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 text-center px-3">Time</span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 text-right">Grade</span>
        </div>

        {/* Scrollable rows */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-10 text-sm font-semibold text-gray-400">
              No submissions match the selected filter.
            </div>
          ) : (
            filteredSubmissions.map((sub) => (
              <div
                key={sub._id}
                className={`grid grid-cols-[1fr_2fr_auto_auto] gap-0 items-center px-4 py-3 transition-colors ${
                  sub.isCorrect === true
                    ? "bg-emerald-50/30"
                    : sub.isCorrect === false
                    ? "bg-rose-50/30"
                    : "hover:bg-gray-50/60"
                }`}
              >
                {/* Student */}
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-bold text-gray-800 block truncate">{sub.userId.name}</span>
                  <span className="text-[10px] text-gray-400 block truncate">{sub.userId.email}</span>
                </div>

                {/* Answer */}
                <div className="min-w-0 pr-3">
                  <p className="text-xs text-gray-700 font-medium line-clamp-2 leading-relaxed">{sub.answerText}</p>
                </div>

                {/* Submission time */}
                <div className="text-center px-3 shrink-0">
                  <span className="text-[10px] text-gray-500 font-bold whitespace-nowrap">
                    {formatIndianTime(sub.createdAt)}
                  </span>
                  {typeof sub.timeTaken === "number" && (
                    <span className="text-[10px] text-gray-400 font-semibold whitespace-nowrap block">
                      in {formatDuration(sub.timeTaken)}
                    </span>
                  )}
                </div>

                {/* Grade actions */}
                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    onClick={() => handleGrade(sub._id, false)}
                    disabled={isSubmitting !== null}
                    title="Mark Incorrect"
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                      sub.isCorrect === false
                        ? "bg-rose-100 border-rose-300 text-rose-700"
                        : "border-gray-200 text-gray-400 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleGrade(sub._id, true)}
                    disabled={isSubmitting !== null}
                    title="Mark Correct"
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                      sub.isCorrect === true
                        ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                        : "border-gray-200 text-gray-400 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600"
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
