import { useState } from "react";
import { Play, Square } from "lucide-react";
import { useUI } from "../../context/UIContext";
import QuestionStage from "./QuestionStage";
import GradingPanel from "./GradingPanel";
import RunSheet from "./RunSheet";
import QuestionForm from "./QuestionForm";
import FinalResults from "./FinalResults";
import { sortQuestions } from "./quizOrder";
import type { QuizArenaData, SessionDetails } from "./useQuizArena";
import type { QuestionItem } from "./types";

type Props = {
  details: SessionDetails;
  arena: Pick<
    QuizArenaData,
    | "startSession"
    | "endSession"
    | "addQuestion"
    | "updateQuestion"
    | "deleteQuestion"
    | "moveQuestion"
    | "openQuestion"
    | "closeQuestion"
    | "revealQuestion"
    | "gradeAnswer"
    | "gradeAnswers"
  >;
  /** Reload the final standings when this changes (useQuizArena's leaderboardVersion). */
  leaderboardVersion: number;
  /** Admins can put an ended quiz's winners on Home. */
  canPublish: boolean;
};

const SESSION_STATUS = { Created: "Getting ready", Started: "Live now", Ended: "Ended" } as const;

/** Where the quiz master prepares a quiz, runs it question by question and marks answers. */
export default function ControlRoom({ details, arena, leaderboardVersion, canPublish }: Props) {
  const { confirm } = useUI();
  // A question picked in the run sheet; otherwise the stage follows the quiz.
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const { session, answers } = details;
  const questions = sortQuestions(details.questions);
  const numberOf = (q: QuestionItem) => questions.indexOf(q) + 1;
  const drafts = questions.filter((q) => q.status === "draft");
  const current = questions.find((q) => q._id === session.currentQuestionId) ?? null;
  const open = questions.find((q) => q.status === "open") ?? null;
  const nextDraft = drafts[0] ?? null;
  const selected =
    questions.find((q) => q._id === pickedId) ?? current ?? nextDraft ?? questions[questions.length - 1] ?? null;

  const total = questions.length;
  const asked = total - drafts.length;
  const toMark = answers.filter((a) => a.isCorrect === null).length;
  const running = session.isActive && session.status === "Started";
  const canAdd = session.isActive && session.status !== "Ended";

  const withNumber = (q: QuestionItem | null) => (q ? { question: q, number: numberOf(q) } : null);

  /** Opening a question puts the stage back on whatever players see. */
  const openAndFollow = async (question: QuestionItem) => {
    const opened = await arena.openQuestion(question);
    if (opened) setPickedId(null);
    return opened;
  };

  const changeSession = async (action: "start" | "end") => {
    if (pending) return;
    if (action === "end") {
      const ok = await confirm({
        title: `End ${session.name}?`,
        message:
          "Answers to any open question close, and players see all their marks and the final standings. You can still mark answers and reveal closed questions afterwards.",
        confirmLabel: "End quiz",
        variant: "warning",
      });
      if (!ok) return;
    }
    setPending(true);
    try {
      await (action === "start" ? arena.startSession(session._id) : arena.endSession(session._id));
    } finally {
      setPending(false);
    }
  };

  const deleteDraft = async (question: QuestionItem, number: number) => {
    const ok = await confirm({
      title: `Delete question ${number}?`,
      message: "It hasn't been asked, so players never saw it. This can't be undone.",
      confirmLabel: "Delete question",
      variant: "danger",
    });
    if (ok) await arena.deleteQuestion(question);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-stone-200 bg-white px-5 py-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-laal-700">
            {SESSION_STATUS[session.status]}
            {!session.isActive && session.status !== "Ended" && ", not the current quiz"}
          </p>
          <h2 className="font-display text-2xl text-stone-900 wrap-break-word">{session.name}</h2>
          <p className="mt-1 text-sm text-stone-600">
            {total === 0 ? (
              "No questions yet."
            ) : (
              <>
                {asked} of {total} {total === 1 ? "question" : "questions"} asked. {answers.length}{" "}
                {answers.length === 1 ? "answer" : "answers"}
                {toMark > 0 ? `, ${toMark} still to mark.` : "."}
              </>
            )}
          </p>
        </div>
        {session.isActive && session.status === "Created" && (
          <button
            type="button"
            onClick={() => changeSession("start")}
            disabled={pending}
            className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-emerald-700 px-6 font-bold text-white transition hover:bg-emerald-800 disabled:bg-emerald-300 cursor-pointer"
          >
            <Play aria-hidden="true" className="h-4 w-4" />
            {pending ? "Starting…" : "Start quiz"}
          </button>
        )}
        {session.status === "Started" && (
          <button
            type="button"
            onClick={() => changeSession("end")}
            disabled={pending}
            className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-stone-800 px-6 font-bold text-white transition hover:bg-stone-900 disabled:bg-stone-400 cursor-pointer"
          >
            <Square aria-hidden="true" className="h-4 w-4" />
            {pending ? "Ending…" : "End quiz"}
          </button>
        )}
      </header>

      {session.status === "Ended" && (
        <FinalResults session={session} version={leaderboardVersion} canPublish={canPublish} standings={false} />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="space-y-6">
          {selected ? (
            <>
              <QuestionStage
                key={`stage-${selected._id}`}
                session={session}
                question={selected}
                number={numberOf(selected)}
                total={total}
                answers={answers.filter((a) => a.questionId === selected._id)}
                openQuestion={withNumber(open)}
                nextDraft={withNumber(nextDraft)}
                onOpen={openAndFollow}
                onClose={arena.closeQuestion}
                onReveal={arena.revealQuestion}
                onSave={arena.updateQuestion}
              />
              {selected.status !== "draft" && (
                <GradingPanel
                  key={`grading-${selected._id}`}
                  question={selected}
                  answers={answers.filter((a) => a.questionId === selected._id)}
                  onGrade={arena.gradeAnswer}
                  onGradeMany={arena.gradeAnswers}
                />
              )}
            </>
          ) : (
            <p className="rounded-md border border-dashed border-stone-300 bg-white px-6 py-10 text-center text-stone-600">
              {canAdd
                ? "Add the quiz's questions with their answers. You can prepare them all now and open them one by one once the quiz starts."
                : "No questions were asked in this quiz."}
            </p>
          )}
        </div>

        <div className="space-y-6">
          <section aria-labelledby="run-sheet-title" className="overflow-hidden rounded-md border border-stone-200 bg-white">
            <h3 id="run-sheet-title" className="border-b border-stone-200 px-4 py-3 font-display text-lg text-stone-900">
              Questions
            </h3>
            <RunSheet
              questions={questions}
              answers={answers}
              selectedId={selected?._id ?? null}
              currentId={running ? (current?._id ?? null) : null}
              canEditDrafts={canAdd}
              onSelect={(q) => setPickedId(q._id)}
              onMove={arena.moveQuestion}
              onDelete={deleteDraft}
            />
          </section>

          {canAdd && (
            <section aria-labelledby="add-question-title" className="rounded-md border border-stone-200 bg-white p-4">
              <h3 id="add-question-title" className="mb-3 font-display text-lg text-stone-900">
                Add a question
              </h3>
              <QuestionForm
                canOpenNow={running && !open}
                onSave={async (fields, openNow) => {
                  const added = await arena.addQuestion(session._id, fields, openNow);
                  if (added && openNow) setPickedId(null);
                  return added;
                }}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
