import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import StatusChip from "./StatusChip";
import { timeLimitLabel } from "./quizOrder";
import type { QuestionItem, SubmissionItem } from "./types";

type Props = {
  /** In quiz order (sortQuestions). */
  questions: QuestionItem[];
  answers: SubmissionItem[];
  selectedId: string | null;
  currentId: string | null;
  /** Drafts can be moved and deleted until the quiz ends. */
  canEditDrafts: boolean;
  onSelect: (question: QuestionItem) => void;
  onMove: (question: QuestionItem, direction: "up" | "down") => void;
  onDelete: (question: QuestionItem, number: number) => void;
};

const iconButton =
  "grid h-10 w-10 place-items-center rounded-sm text-stone-600 transition hover:bg-laal-50 hover:text-laal-700 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-600 cursor-pointer disabled:cursor-not-allowed";

/** Every question in the quiz, in order, with where each one is in the loop. */
export default function RunSheet({
  questions,
  answers,
  selectedId,
  currentId,
  canEditDrafts,
  onSelect,
  onMove,
  onDelete,
}: Props) {
  if (questions.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-stone-600">No questions yet. Add the first one below.</p>;
  }

  const firstDraft = questions.findIndex((q) => q.status === "draft");

  return (
    <ol className="divide-y divide-stone-100">
      {questions.map((question, index) => {
        const number = index + 1;
        const isSelected = question._id === selectedId;
        const forQuestion = answers.filter((a) => a.questionId === question._id);
        const toMark = forQuestion.filter((a) => a.isCorrect === null).length;
        const isDraft = question.status === "draft";
        return (
          <li
            key={question._id}
            className={`flex items-stretch border-l-[3px] ${isSelected ? "border-l-laal-600 bg-laal-50" : "border-l-transparent"}`}
          >
            <button
              type="button"
              onClick={() => onSelect(question)}
              aria-current={isSelected ? "true" : undefined}
              className="min-w-0 flex-1 px-3 py-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-laal-500"
            >
              <span className="flex items-baseline gap-2">
                <span className="shrink-0 font-display text-base text-stone-900 tabular-nums">{number}.</span>
                <span className="line-clamp-2 text-sm text-stone-800">{question.questionText}</span>
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-6 text-xs text-stone-600">
                <StatusChip status={question.status} />
                {question._id === currentId && question.status !== "open" && (
                  <span className="font-semibold text-stone-700">On players' screens</span>
                )}
                {!isDraft && (
                  <span>
                    {forQuestion.length} {forQuestion.length === 1 ? "answer" : "answers"}
                    {toMark > 0 && <span className="font-semibold text-amber-800">, {toMark} to mark</span>}
                  </span>
                )}
                {isDraft && (question.type === "choice" || question.timeLimit !== null) && (
                  <span>
                    {[question.type === "choice" && "Options", question.timeLimit !== null && timeLimitLabel(question.timeLimit)]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}
                {isDraft && !question.answer && <span className="font-semibold text-amber-800">No answer yet</span>}
              </span>
            </button>
            {isDraft && canEditDrafts && (
              <span className="flex shrink-0 items-center pr-1">
                <button
                  type="button"
                  onClick={() => onMove(question, "up")}
                  disabled={index === firstDraft}
                  aria-label={`Move question ${number} up`}
                  className={iconButton}
                >
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(question, "down")}
                  disabled={index === questions.length - 1}
                  aria-label={`Move question ${number} down`}
                  className={iconButton}
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(question, number)}
                  aria-label={`Delete question ${number}`}
                  className={iconButton}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
