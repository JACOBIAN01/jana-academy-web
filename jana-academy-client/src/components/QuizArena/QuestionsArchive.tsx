import { History, MessageSquareText, CircleCheck, CircleX, Hourglass } from "lucide-react";
import type { QuestionItem } from "./ActiveQuestionCard";
import type { SubmissionItem } from "./GradingPanel";

interface QuestionsArchiveProps {
  /** Submission counts and filters; only quiz staff get the answers they count. */
  showStaffStats: boolean;
  questions: QuestionItem[];
  selectedQuestionId: string | null;
  sessionAnswers?: SubmissionItem[];
  filter: "all" | "pending" | "correct" | "incorrect";
  setFilter: (f: "all" | "pending" | "correct" | "incorrect") => void;
  onSelectQuestion: (id: string) => void;
}

export default function QuestionsArchive({
  showStaffStats,
  questions,
  selectedQuestionId,
  sessionAnswers = [],
  filter,
  setFilter,
  onSelectQuestion,
}: QuestionsArchiveProps) {
  // Calculate overall session-wide statistics
  const totalSubmissions = sessionAnswers.length;
  const correctCount = sessionAnswers.filter((s) => s.isCorrect === true).length;
  const incorrectCount = sessionAnswers.filter((s) => s.isCorrect === false).length;
  const pendingCount = sessionAnswers.filter((s) => s.isCorrect === null).length;


  return (
    <div className="space-y-6 w-full max-w-2xl mx-auto">
      {showStaffStats && (
        <>
          {/* Stats Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:hidden">
            <div className="bg-white border border-stone-200 rounded-md p-4">
              <span className="text-sm text-stone-500 font-semibold block">Total Submissions</span>
              <span className="text-2xl font-bold text-stone-800 block mt-1">{totalSubmissions}</span>
            </div>
            <div className="bg-white border border-stone-200 rounded-md p-4">
              <span className="text-sm text-stone-500 font-semibold block">Correct</span>
              <span className="text-2xl font-bold text-emerald-600 block mt-1">{correctCount}</span>
            </div>
            <div className="bg-white border border-stone-200 rounded-md p-4">
              <span className="text-sm text-stone-500 font-semibold block">Incorrect</span>
              <span className="text-2xl font-bold text-laal-600 block mt-1">{incorrectCount}</span>
            </div>
            <div className="bg-white border border-stone-200 rounded-md p-4">
              <span className="text-sm text-stone-500 font-semibold block">Pending</span>
              <span className="text-2xl font-bold text-amber-600 block mt-1">{pendingCount}</span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 bg-stone-100 p-1.5 rounded-md self-start print:hidden">
            {(["all", "pending", "correct", "incorrect"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`px-4 py-1.5 rounded-sm text-sm font-semibold capitalize transition cursor-pointer ${
                  filter === t
                    ? "bg-white text-stone-900 "
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}

      <aside className="w-full bg-white border border-stone-200 rounded-md p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
          <History className="w-5 h-5 text-laal-600" />
          <h2 className="text-base font-bold text-stone-900">Session Questions</h2>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto max-h-[350px] md:max-h-[500px] pr-1">
          {questions.length === 0 ? (
            <div className="text-center py-6 text-xs text-stone-500 font-semibold">
              No questions released yet.
            </div>
          ) : (
            questions.map((q, idx) => {
              const isSelected = selectedQuestionId === q._id;
              const displayIdx = questions.length - idx; // Index counting from oldest to newest

              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => onSelectQuestion(q._id)}
                  className={`w-full text-left p-3 rounded-md border transition-all cursor-pointer flex items-start gap-2.5 ${
                    isSelected
                      ? "bg-laal-50 border-laal-200 "
                      : "bg-stone-50/40 hover:bg-stone-50 border-stone-200"
                  }`}
                >
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                    isSelected ? "bg-laal-100 text-laal-700" : "bg-stone-200/70 text-stone-600"
                  }`}>
                    Q{displayIdx}
                  </span>

                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-semibold line-clamp-2 leading-relaxed ${
                      isSelected ? "text-laal-950 font-bold" : "text-stone-700"
                    }`}>
                      {q.questionText}
                    </p>
                    
                    {(() => {
                      const qAnswers = sessionAnswers.filter((ans) => ans.questionId === q._id);
                      const total = qAnswers.length;
                      const correct = qAnswers.filter((a) => a.isCorrect === true).length;
                      const incorrect = qAnswers.filter((a) => a.isCorrect === false).length;
                      const pending = qAnswers.filter((a) => a.isCorrect === null).length;

                      return (
                        <div className="flex items-center justify-between mt-1.5 flex-wrap gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                              q.isActive ? "bg-emerald-500 animate-pulse-brief" : "bg-stone-300"
                            }`} />
                            <span className="text-sm font-semibold text-stone-500 ">
                              {q.isActive ? "Active Round" : "Archived"}
                            </span>
                          </div>

                          {sessionAnswers.length > 0 && (
                            <div className="flex items-center gap-2 text-xs font-bold text-stone-500">
                              <span className="inline-flex items-center gap-1">
                                <MessageSquareText aria-hidden="true" className="h-3.5 w-3.5" />
                                {total}<span className="sr-only"> submissions,</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CircleCheck aria-hidden="true" className="h-3.5 w-3.5" />
                                {correct}<span className="sr-only"> correct,</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-laal-600">
                                <CircleX aria-hidden="true" className="h-3.5 w-3.5" />
                                {incorrect}<span className="sr-only"> incorrect,</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <Hourglass aria-hidden="true" className="h-3.5 w-3.5" />
                                {pending}<span className="sr-only"> pending</span>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
