import { History } from "lucide-react";
import type { QuestionItem } from "./ActiveQuestionCard";

interface QuestionsArchiveProps {
  questions: QuestionItem[];
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string) => void;
}

export default function QuestionsArchive({
  questions,
  selectedQuestionId,
  onSelectQuestion,
}: QuestionsArchiveProps) {
  return (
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
                  
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                      q.isActive ? "bg-emerald-500 animate-pulse" : "bg-gray-300"
                    }`} />
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wide">
                      {q.isActive ? "Active Round" : "Archived"}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
