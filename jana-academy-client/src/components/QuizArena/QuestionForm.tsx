import { useId, useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import ImageUploadField, { type ImageChoice } from "../UI/ImageUploadField";
import { useUI } from "../../context/UIContext";
import { serverUrl } from "../../utils/api";
import { imageChoiceToUpload } from "../../utils/imageCompressor";
import {
  DEFAULT_POINTS,
  MAX_OPTIONS,
  MAX_POINTS_PER_ANSWER,
  MIN_OPTIONS,
  optionLetter,
  parsePoints,
  TIME_LIMITS,
  timeLimitLabel,
} from "./quizOrder";
import type { QuestionFields } from "./useQuizArena";
import type { QuestionItem, QuestionType } from "./types";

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
const lockedClass = "bg-stone-50 text-stone-600";

const TYPES: { id: QuestionType; label: string }[] = [
  { id: "text", label: "Type an answer" },
  { id: "choice", label: "Pick an option" },
];

const BLANK_OPTIONS = ["", "", "", ""];
const NO_PICTURE: ImageChoice = { file: null, link: "" };

/** Matches the server closely enough to catch the same option typed twice. */
const sameText = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** What's wrong with these options, or null. */
function optionsProblem(options: string[], correct: number | null) {
  const filled = options.filter((o) => o.trim());
  if (filled.length < MIN_OPTIONS) return `Write at least ${MIN_OPTIONS} options.`;
  if (filled.some((o, i) => filled.findIndex((other) => sameText(o, other)) !== i)) {
    return "Each option must be different.";
  }
  if (correct === null || !options[correct]?.trim()) return "Choose the correct option.";
  return null;
}

/** Writes a question with its answer, for the quiz master. */
export default function QuestionForm({ question, canOpenNow = false, onSave, onCancel }: Props) {
  const id = useId();
  const { addToast } = useUI();
  const editing = !!question;
  // What players have seen stays as they saw it: wording, type, options, time.
  const asked = editing && question.status !== "draft";
  const [type, setType] = useState<QuestionType>(question?.type ?? "text");
  const [questionText, setQuestionText] = useState(question?.questionText ?? "");
  const [answer, setAnswer] = useState(question?.type === "choice" ? "" : (question?.answer ?? ""));
  const [acceptedText, setAcceptedText] = useState((question?.acceptedAnswers ?? []).join("\n"));
  const [options, setOptions] = useState<string[]>(
    question?.type === "choice" && question.options.length > 0 ? question.options : BLANK_OPTIONS
  );
  const [correct, setCorrect] = useState<number | null>(question?.correctOption ?? null);
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [pointsText, setPointsText] = useState(String(question?.points ?? DEFAULT_POINTS));
  const [timeLimit, setTimeLimit] = useState<number | null>(question?.timeLimit ?? null);
  const [picture, setPicture] = useState<ImageChoice>(NO_PICTURE);
  const [removePicture, setRemovePicture] = useState(false);
  const [showPicture, setShowPicture] = useState(!!question?.image);
  const [imageAlt, setImageAlt] = useState(question?.imageAlt ?? "");
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const points = parsePoints(pointsText);
  const choiceProblem = type === "choice" ? optionsProblem(options, correct) : null;
  const limits = timeLimit !== null && !TIME_LIMITS.includes(timeLimit) ? [...TIME_LIMITS, timeLimit] : TIME_LIMITS;

  const reset = () => {
    setQuestionText("");
    setAnswer("");
    setAcceptedText("");
    setOptions(BLANK_OPTIONS);
    setCorrect(null);
    setExplanation("");
    setPicture(NO_PICTURE);
    setImageAlt("");
    setShowPicture(false);
    setTried(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (saving || points === null || !questionText.trim() || choiceProblem) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const openNow = submitter?.getAttribute("value") === "open";

    const fields: QuestionFields = { explanation: explanation.trim(), points };
    if (!asked) Object.assign(fields, { questionText: questionText.trim(), type, timeLimit });
    if (type === "choice") {
      // Blank rows are dropped, so find the correct option's place among the rest.
      const kept = options.map((o, i) => ({ text: o.trim(), i })).filter((o) => o.text);
      if (!asked) fields.options = kept.map((o) => o.text);
      fields.correctOption = kept.findIndex((o) => o.i === correct);
    } else {
      fields.answer = answer.trim();
      fields.acceptedAnswers = acceptedText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    }

    setSaving(true);
    try {
      // Players have seen an asked question's picture, so only its description can change.
      if (!asked) {
        const newPicture = await imageChoiceToUpload(picture);
        if (newPicture) fields.image = newPicture;
        else if (removePicture && question?.image) fields.image = null;
      }
      if (fields.image !== null && (fields.image || question?.image)) fields.imageAlt = imageAlt.trim();
      if ((await onSave(fields, openNow)) && !editing) reset();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "This picture can't be used.", "error");
    } finally {
      setSaving(false);
    }
  };

  const setOption = (index: number, text: string) => setOptions((all) => all.map((o, i) => (i === index ? text : o)));
  const removeOption = (index: number) => {
    setOptions((all) => all.filter((_, i) => i !== index));
    setCorrect((c) => (c === null || c === index ? null : c > index ? c - 1 : c));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          readOnly={asked}
          onChange={(e) => setQuestionText(e.target.value)}
          aria-invalid={tried && !questionText.trim()}
          aria-describedby={asked ? `${id}-text-hint` : tried && !questionText.trim() ? `${id}-text-error` : undefined}
          className={`${fieldClass} ${asked ? lockedClass : ""}`}
        />
        {asked ? (
          <p id={`${id}-text-hint`} className="text-sm text-stone-600">
            Players have seen this question, so its wording, options and time limit can't change.
          </p>
        ) : (
          tried &&
          !questionText.trim() && (
            <p id={`${id}-text-error`} className="text-sm font-semibold text-laal-700">
              Write the question.
            </p>
          )
        )}
      </div>

      {!asked && (
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-bold text-stone-800">Players answer by</legend>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <label
                key={t.id}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border px-4 text-sm font-semibold transition has-focus-visible:ring-2 has-focus-visible:ring-laal-500 ${
                  type === t.id
                    ? "border-laal-600 bg-laal-50 text-laal-800"
                    : "border-stone-200 bg-white text-stone-700 hover:border-laal-300"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-type`}
                  value={t.id}
                  checked={type === t.id}
                  onChange={() => setType(t.id)}
                  className="h-4 w-4 accent-laal-600"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {type === "choice" ? (
        <fieldset className="space-y-2" aria-describedby={`${id}-options-hint`}>
          <legend className="text-sm font-bold text-stone-800">Options</legend>
          <p id={`${id}-options-hint`} className="text-sm text-stone-600">
            {asked
              ? "Changing the correct option re-marks every pick at once."
              : "Tick the correct one. Picks are marked the moment they're sent; players see their mark at the reveal."}
          </p>
          <ul className="space-y-2">
            {options.map((option, index) => {
              const letter = optionLetter(index);
              return (
                <li key={index} className="flex items-center gap-2">
                  <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-sm has-focus-visible:ring-2 has-focus-visible:ring-laal-500">
                    <input
                      type="radio"
                      name={`${id}-correct`}
                      checked={correct === index}
                      onChange={() => setCorrect(index)}
                      aria-label={`Option ${letter} is correct`}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    <span aria-hidden="true" className="w-4 font-display text-lg text-stone-700">
                      {letter}
                    </span>
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={option}
                    readOnly={asked}
                    onChange={(e) => setOption(index, e.target.value)}
                    aria-label={`Option ${letter}`}
                    className={`${fieldClass} min-h-11 ${asked ? lockedClass : ""} ${
                      correct === index ? "border-emerald-600" : ""
                    }`}
                  />
                  {!asked && options.length > MIN_OPTIONS && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      aria-label={`Remove option ${letter}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm text-stone-500 hover:text-laal-700 cursor-pointer"
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {!asked && options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={() => setOptions((all) => [...all, ""])}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-sm font-semibold text-laal-700 hover:text-laal-800 cursor-pointer"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Add an option
            </button>
          )}
          {tried && choiceProblem && (
            <p role="alert" className="text-sm font-semibold text-laal-700">
              {choiceProblem}
            </p>
          )}
        </fieldset>
      ) : (
        <>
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
            <label htmlFor={`${id}-accepted`} className="block text-sm font-bold text-stone-800">
              Other answers to accept <span className="font-normal text-stone-600">(optional, one per line)</span>
            </label>
            <textarea
              id={`${id}-accepted`}
              rows={2}
              value={acceptedText}
              onChange={(e) => setAcceptedText(e.target.value)}
              aria-describedby={`${id}-accepted-hint`}
              className={fieldClass}
            />
            <p id={`${id}-accepted-hint`} className="text-sm text-stone-600">
              Answers matching the answer or one of these, ignoring case, spaces and punctuation, are suggested as
              correct while you mark. Players never see this list.
            </p>
          </div>
        </>
      )}

      {showPicture ? (
        <fieldset className="space-y-3 rounded-sm border border-stone-200 p-3">
          <legend className="px-1 text-sm font-bold text-stone-800">
            Picture <span className="font-normal text-stone-600">(optional)</span>
          </legend>
          {asked ? (
            question.image && (
              <>
                <img
                  src={serverUrl(question.image)}
                  alt=""
                  className="max-h-48 w-auto max-w-full rounded-sm border border-stone-200 object-contain"
                />
                <p className="text-sm text-stone-600">Players have seen this picture, so it can't change.</p>
              </>
            )
          ) : removePicture ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-700">
              The picture will be removed when you save.
              <button
                type="button"
                onClick={() => setRemovePicture(false)}
                className="min-h-11 font-semibold text-laal-700 hover:text-laal-800 cursor-pointer"
              >
                Keep it
              </button>
            </p>
          ) : (
            <>
              <ImageUploadField
                value={picture}
                onChange={setPicture}
                currentSrc={question?.image ? serverUrl(question.image) : undefined}
                onInvalidFile={(message) => addToast(message, "error")}
                fileLabel="Picture file"
                linkLabel="Or a link to a picture"
                linkPlaceholder="https://…"
              />
              {question?.image && !picture.file && !picture.link.trim() && (
                <button
                  type="button"
                  onClick={() => setRemovePicture(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-laal-700 hover:text-laal-800 cursor-pointer"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                  Remove picture
                </button>
              )}
            </>
          )}
          {!removePicture && (
            <div className="space-y-1">
              <label htmlFor={`${id}-alt`} className="block text-sm font-semibold text-stone-800">
                What the picture shows <span className="font-normal text-stone-600">(for screen readers)</span>
              </label>
              <input
                id={`${id}-alt`}
                type="text"
                maxLength={300}
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                aria-describedby={`${id}-alt-hint`}
                className={`${fieldClass} min-h-11`}
              />
              <p id={`${id}-alt-hint`} className="text-sm text-stone-600">
                Leave out anything that gives the answer away.
              </p>
            </div>
          )}
        </fieldset>
      ) : (
        !asked && (
          <button
            type="button"
            onClick={() => setShowPicture(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-sm font-semibold text-laal-700 hover:text-laal-800 cursor-pointer"
          >
            <ImagePlus aria-hidden="true" className="h-4 w-4" />
            Add a picture
          </button>
        )
      )}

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

      <div className="flex flex-wrap gap-x-6 gap-y-4">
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

        <div className="space-y-1">
          <label htmlFor={`${id}-time`} className="block text-sm font-bold text-stone-800">
            Time to answer
          </label>
          <select
            id={`${id}-time`}
            value={timeLimit ?? ""}
            disabled={asked}
            onChange={(e) => setTimeLimit(e.target.value === "" ? null : Number(e.target.value))}
            aria-describedby={`${id}-time-hint`}
            className={`${fieldClass} min-h-11 w-auto pr-8 ${asked ? lockedClass : ""}`}
          >
            <option value="">No limit</option>
            {limits.map((seconds) => (
              <option key={seconds} value={seconds}>
                {timeLimitLabel(seconds)}
              </option>
            ))}
          </select>
          <p id={`${id}-time-hint`} className="max-w-xs text-sm text-stone-600">
            {timeLimit === null ? "You close answers yourself." : "Answers close by themselves when time is up."}
          </p>
        </div>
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
