import { useId, useState } from "react";
import { DEFAULT_POINTS, MAX_POINTS_PER_ANSWER, parsePoints } from "./quizOrder";
import type { QuestionFields } from "./useQuizArena";
import type { QuestionItem } from "./types";

type Props = {
  /** The question being edited; a new question when left out. */
  question?: QuestionItem;
  /** Offer "Add and open now" next to "Add to quiz". */
  canOpenNow?: boolean;
  /** Resolves to true once saved; what was typed is kept when it fails. */
  onSave: (fields: QuestionFields, openNow: boolean) => Promise<boolean>;
  onCancel?: () => void;
};

const fieldClass =
  "w-full rounded-sm border border-field px-3 py-2 text-base text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden sm:text-sm";

/** Writes a question with its answer, for the quiz master. */
export default function QuestionForm({ question, canOpenNow = false, onSave, onCancel }: Props) {
  const id = useId();
  const editing = !!question;
  // Players have seen asked questions, so only a draft's wording can change.
  const lockText = editing && question.status !== "draft";
  const [questionText, setQuestionText] = useState(question?.questionText ?? "");
  const [answer, setAnswer] = useState(question?.answer ?? "");
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [pointsText, setPointsText] = useState(String(question?.points ?? DEFAULT_POINTS));
  const [saving, setSaving] = useState(false);
  const points = parsePoints(pointsText);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving || points === null || !questionText.trim()) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const openNow = submitter?.getAttribute("value") === "open";
    const fields: QuestionFields = { answer: answer.trim(), explanation: explanation.trim(), points };
    if (!lockText) fields.questionText = questionText.trim();
    setSaving(true);
    try {
      if ((await onSave(fields, openNow)) && !editing) {
        setQuestionText("");
        setAnswer("");
        setExplanation("");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor={`${id}-text`} className="block text-sm font-bold text-stone-800">
          Question
        </label>
        <textarea
          id={`${id}-text`}
          required
          rows={4}
          maxLength={2000}
          value={questionText}
          readOnly={lockText}
          onChange={(e) => setQuestionText(e.target.value)}
          aria-describedby={lockText ? `${id}-text-hint` : undefined}
          className={`${fieldClass} ${lockText ? "bg-stone-50 text-stone-600" : ""}`}
        />
        {lockText && (
          <p id={`${id}-text-hint`} className="text-sm text-stone-600">
            Players have seen this question, so its wording can't change.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor={`${id}-answer`} className="block text-sm font-bold text-stone-800">
          Answer
        </label>
        <input
          id={`${id}-answer`}
          type="text"
          maxLength={500}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          aria-describedby={`${id}-answer-hint`}
          className={`${fieldClass} min-h-11`}
        />
        <p id={`${id}-answer-hint`} className="text-sm text-stone-600">
          Graders see it while marking. Players see it when you reveal it.
        </p>
      </div>

      <div className="space-y-1">
        <label htmlFor={`${id}-explanation`} className="block text-sm font-bold text-stone-800">
          Explanation <span className="font-normal text-stone-600">(optional)</span>
        </label>
        <textarea
          id={`${id}-explanation`}
          rows={2}
          maxLength={2000}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          className={fieldClass}
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={`${id}-points`} className="block text-sm font-bold text-stone-800">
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
          className={`${fieldClass} min-h-11 w-24`}
        />
        {points === null && (
          <p id={`${id}-points-error`} className="text-sm font-semibold text-laal-700">
            Enter whole points from 0 to {MAX_POINTS_PER_ANSWER}.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          value="save"
          disabled={saving}
          className="min-h-11 rounded-sm bg-laal-600 px-5 font-bold text-white transition hover:bg-laal-700 disabled:bg-laal-300 cursor-pointer"
        >
          {editing ? "Save question" : "Add to quiz"}
        </button>
        {!editing && canOpenNow && (
          <button
            type="submit"
            value="open"
            disabled={saving}
            className="min-h-11 rounded-sm border border-laal-300 bg-white px-5 font-bold text-laal-700 transition hover:bg-laal-50 disabled:opacity-60 cursor-pointer"
          >
            Add and open now
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-sm px-4 font-semibold text-stone-700 hover:text-laal-700 cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
