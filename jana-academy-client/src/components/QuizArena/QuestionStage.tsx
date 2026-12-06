import { useState } from "react";
import { Eye, Lock, Pencil, Play } from "lucide-react";
import QuestionSlate from "./QuestionSlate";
import QuestionForm from "./QuestionForm";
import OptionList from "./OptionList";
import Countdown from "./Countdown";
import { useSecondsLeft } from "./useSecondsLeft";
import { STATUS_LABELS, timeLimitLabel } from "./quizOrder";
import type { QuestionFields } from "./useQuizArena";
import type { QuestionItem, SessionItem, SubmissionItem } from "./types";

type Props = {
  session: SessionItem;
  question: QuestionItem;
  number: number;
  total: number;
  answers: SubmissionItem[];
  /** The question taking answers now, if any. */
  openQuestion: { question: QuestionItem; number: number } | null;
  /** The next draft in order, if any. */
  nextDraft: { question: QuestionItem; number: number } | null;
  onOpen: (question: QuestionItem) => Promise<boolean>;
  onClose: (question: QuestionItem) => Promise<boolean>;
  onReveal: (question: QuestionItem) => Promise<boolean>;
  onSave: (question: QuestionItem, fields: QuestionFields) => Promise<boolean>;
};

const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-laal-600 px-6 font-bold text-white transition hover:bg-laal-700 disabled:bg-laal-300 disabled:cursor-not-allowed cursor-pointer";
const secondary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition hover:border-laal-300 hover:text-laal-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

/** The selected question, its answer and the button that moves it along the loop. */
export default function QuestionStage({
  session,
  question,
  number,
  total,
  answers,
  openQuestion,
  nextDraft,
  onOpen,
  onClose,
  onReveal,
  onSave,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const secondsLeft = useSecondsLeft(question.status === "open" ? question.closesAt : null);
  const choice = question.type === "choice";

  const run = async (action: () => Promise<boolean>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const running = session.isActive && session.status === "Started";
  const toMark = choice ? 0 : answers.filter((a) => a.isCorrect === null).length;
  // Staff see the picks as they come in.
  const pickCounts = choice ? question.options.map((_, i) => answers.filter((a) => a.choice === i).length) : null;
  const otherOpen = openQuestion && openQuestion.question._id !== question._id ? openQuestion : null;

  // Why the next question can't be opened yet, if it can't.
  const ended = session.status === "Ended";
  const openBlocker = !running
    ? ended
      ? "This quiz has ended."
      : !session.isActive
        ? "This isn't the current quiz, so its questions can't be opened."
        : "Start the quiz to open questions."
    : otherOpen
      ? `Close answers to question ${otherOpen.number} first.`
      : null;

  // Once the quiz has ended no question can be opened, so don't offer one.
  const openNextButton = !ended && nextDraft && nextDraft.question._id !== question._id && (
    <button
      type="button"
      onClick={() => run(() => onOpen(nextDraft.question))}
      disabled={busy || !!openBlocker}
      className={question.status === "revealed" ? primary : secondary}
    >
      <Play aria-hidden="true" className="h-4 w-4" />
      Open question {nextDraft.number}
    </button>
  );

  let controls: React.ReactNode;
  let note: React.ReactNode = null;
  switch (question.status) {
    case "draft":
      if (ended) {
        note = "The quiz ended before this question was asked.";
        break;
      }
      controls = (
        <button type="button" onClick={() => run(() => onOpen(question))} disabled={busy || !!openBlocker} className={primary}>
          <Play aria-hidden="true" className="h-4 w-4" />
          Open question
        </button>
      );
      note = openBlocker;
      break;
    case "open":
      controls = (
        <button type="button" onClick={() => run(() => onClose(question))} disabled={busy} className={primary}>
          <Lock aria-hidden="true" className="h-4 w-4" />
          Close answers
        </button>
      );
      note = (
        <>
          {answers.length} {answers.length === 1 ? "answer" : "answers"} so far.
          {question.closesAt && " Answers close by themselves when time is up, or close them sooner."}
        </>
      );
      break;
    case "closed":
      controls = (
        <>
          <button
            type="button"
            onClick={() => run(() => onReveal(question))}
            disabled={busy || !question.answer}
            className={primary}
          >
            <Eye aria-hidden="true" className="h-4 w-4" />
            Reveal answer
          </button>
          {openNextButton}
        </>
      );
      note = !question.answer
        ? choice
          ? "Choose the correct option before revealing it: choose Edit."
          : "Write the answer before revealing it: choose Edit."
        : toMark > 0
          ? `${toMark} ${toMark === 1 ? "answer is" : "answers are"} still to mark. Players whose answer isn't marked will see "not marked yet" until you mark it.`
          : null;
      break;
    case "revealed":
      controls = openNextButton;
      note =
        running && !nextDraft
          ? "That was the last prepared question. Add another below, or end the quiz."
          : nextDraft && openBlocker && !ended
            ? openBlocker
            : null;
      break;
  }

  return (
    <section aria-label={`Question ${number}`} className="space-y-4 rounded-md border border-stone-200 bg-white p-4 sm:p-5">
      <QuestionSlate
        number={number}
        total={total}
        points={question.points}
        questionText={question.questionText}
        image={question.image}
        imageAlt={question.imageAlt}
        aside={
          <span className="text-sm font-semibold text-zari-100">
            {STATUS_LABELS[question.status]}
            {question.status === "draft" && question.timeLimit !== null && `, ${timeLimitLabel(question.timeLimit)} to answer`}
          </span>
        }
      />

      {secondsLeft !== null && <Countdown secondsLeft={secondsLeft} timeLimit={question.timeLimit} />}

      {editing ? (
        <QuestionForm
          question={question}
          onSave={async (fields) => {
            const saved = await onSave(question, fields);
            if (saved) setEditing(false);
            return saved;
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-sm border border-zari-300 bg-zari-50 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-zari-800">
              {choice ? "Options" : "Answer"}
              {question.status !== "revealed" && " (players can't see the answer yet)"}
            </p>
            {choice ? (
              <div className="mt-2">
                <OptionList
                  options={question.options}
                  correctOption={question.correctOption}
                  counts={question.status === "draft" ? null : (question.choiceCounts ?? pickCounts)}
                />
              </div>
            ) : question.answer ? (
              <p className="mt-0.5 whitespace-pre-line font-display text-lg text-stone-900">{question.answer}</p>
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-amber-800">No answer written yet.</p>
            )}
            {!choice && (question.acceptedAnswers?.length ?? 0) > 0 && (
              <p className="mt-1 text-sm text-stone-700">
                Also accepted: {question.acceptedAnswers?.join(", ")}
              </p>
            )}
            {question.explanation && (
              <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{question.explanation}</p>
            )}
          </div>
          {question.status !== "revealed" && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-3 text-sm font-semibold text-stone-700 hover:text-laal-700 cursor-pointer"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </button>
          )}
        </div>
      )}

      {!editing && (controls || note) && (
        <div className="space-y-2">
          {controls && <div className="flex flex-wrap gap-3">{controls}</div>}
          {note && <p className="text-sm text-stone-600">{note}</p>}
        </div>
      )}
    </section>
  );
}
