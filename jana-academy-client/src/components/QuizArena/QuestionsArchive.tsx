import { History } from "lucide-react";
import type { QuestionItem } from "./ActiveQuestionCard";
import type { SubmissionItem } from "./GradingPanel";

interface QuestionsArchiveProps {
  questions: QuestionItem[];
  selectedQuestionId: string | null;
  sessionAnswers?: SubmissionItem[];
  filter: "all" | "pending" | "correct" | "incorrect";
  setFilter: (f: "all" | "pending" | "correct" | "incorrect") => void;
  onSelectQuestion: (id: string) => void;
}

export default function QuestionsArchive({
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
      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Submissions</span>
          <span className="text-2xl font-black text-gray-800 block mt-1">{totalSubmissions}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Correct</span>
          <span className="text-2xl font-black text-emerald-600 block mt-1">{correctCount}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Incorrect</span>
          <span className="text-2xl font-black text-rose-600 block mt-1">{incorrectCount}</span>
        </div>
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-xs">
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Pending</span>
          <span className="text-2xl font-black text-amber-500 block mt-1">{pendingCount}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 bg-gray-100 p-1.5 rounded-2xl self-start print:hidden">
        {(["all", "pending", "correct", "incorrect"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              filter === t
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <aside className="w-full bg-white border border-rose-100 rounded-3xl p-5 shadow-lg shadow-rose-50/50 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-gray-150 pb-3">
          <History className="w-5 h-5 text-rose-600" />
          <h2 className="text-base font-bold text-gray-900">Session Questions</h2>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto max-h-[350px] md:max-h-[500px] scrollbar-hide pr-1">
          {questions.length === 0 ? (
            <div className="text-center py-6 text-xs text-gray-400 font-semibold">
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
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                    isSelected
                      ? "bg-rose-50/60 border-rose-200 shadow-xs"
                      : "bg-gray-50/40 hover:bg-gray-50 border-gray-150/45"
                  }`}
                >
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                    isSelected ? "bg-rose-100 text-rose-700" : "bg-gray-200/70 text-gray-600"
                  }`}>
                    Q{displayIdx}
                  </span>

                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-semibold line-clamp-2 leading-relaxed ${
                      isSelected ? "text-rose-950 font-bold" : "text-gray-700"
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
                              q.isActive ? "bg-emerald-500 animate-pulse" : "bg-gray-300"
                            }`} />
                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wide">
                              {q.isActive ? "Active Round" : "Archived"}
                            </span>
                          </div>

                          {sessionAnswers.length > 0 && (
                            <div className="flex items-center gap-2 text-[9px] font-bold text-gray-400">
                              <span>📝 {total}</span>
                              <span className="text-emerald-600">🟢 {correct}</span>
                              <span className="text-rose-600">🔴 {incorrect}</span>
                              <span className="text-amber-500">⏳ {pending}</span>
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
