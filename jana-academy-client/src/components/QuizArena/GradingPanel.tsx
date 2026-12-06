import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Sparkles, X } from "lucide-react";
import { formatDuration } from "../../utils/timeFormatter";
import { DEFAULT_POINTS, MAX_POINTS_PER_ANSWER, optionLetter, parsePoints } from "./quizOrder";
import type { QuestionItem, SubmissionItem } from "./types";

type Filter = "all" | "pending" | "correct" | "incorrect";

type Props = {
  /** Remount (key) per question, so the points start from that question's. */
  question: QuestionItem;
  /** This question's answers, oldest first. */
  answers: SubmissionItem[];
  onGrade: (answer: SubmissionItem, isCorrect: boolean, points: number) => Promise<boolean>;
  onGradeMany: (question: QuestionItem, answerIds: string[], isCorrect: boolean, points: number) => Promise<boolean>;
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "To mark" },
  { id: "all", label: "All" },
  { id: "correct", label: "Correct" },
  { id: "incorrect", label: "Wrong" },
];

const matches = (answer: SubmissionItem, filter: Filter) =>
  filter === "all" ||
  (filter === "pending" && answer.isCorrect === null) ||
  (filter === "correct" && answer.isCorrect === true) ||
  (filter === "incorrect" && answer.isCorrect === false);

/** Answers that are the same once case, spaces and punctuation are ignored. */
type Group = {
  key: string;
  /** How the earliest player wrote it. */
  text: string;
  /** Other ways players wrote the same answer. */
  variants: string[];
  answers: SubmissionItem[];
  /** It matches the answer or another accepted answer. */
  suggested: boolean;
};

function groupAnswers(answers: SubmissionItem[], matchKeys: string[]): Group[] {
  const groups = new Map<string, Group>();
  for (const answer of answers) {
    const normalized = answer.normalizedText ?? "";
    // An answer of only punctuation matches nothing, so it stands alone.
    const key = normalized ? `n:${normalized}` : `a:${answer._id}`;
    const group = groups.get(key);
    if (group) {
      group.answers.push(answer);
      const text = answer.answerText.trim();
      if (text !== group.text && !group.variants.includes(text)) group.variants.push(text);
    } else {
      groups.set(key, {
        key,
        text: answer.answerText.trim(),
        variants: [],
        answers: [answer],
        suggested: !!normalized && matchKeys.includes(normalized),
      });
    }
  }
  // Suggestions first, then the most common answers.
  return [...groups.values()].sort(
    (a, b) => Number(b.suggested) - Number(a.suggested) || b.answers.length - a.answers.length
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const markButton = (pressed: boolean, tone: "wrong" | "correct") =>
  `inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-sm border px-3 text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${
    tone === "wrong"
      ? pressed
        ? "border-laal-300 bg-laal-100 text-laal-800"
        : "border-stone-200 bg-white text-stone-700 hover:border-laal-200 hover:text-laal-700"
      : pressed
        ? "border-emerald-300 bg-emerald-100 text-emerald-800"
        : "border-stone-200 bg-white text-stone-700 hover:border-emerald-200 hover:text-emerald-700"
  }`;

const rowTone = (answers: SubmissionItem[]) =>
  answers.every((a) => a.isCorrect === true)
    ? "bg-emerald-50/60"
    : answers.every((a) => a.isCorrect === false)
      ? "bg-laal-50"
      : "";

/** Who picked what in a choice question. Picks are marked by the server, so there's nothing to mark. */
function ChoicePicks({ question, answers }: { question: QuestionItem; answers: SubmissionItem[] }) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="overflow-hidden rounded-md border border-stone-200 bg-white">
      <div className="space-y-1 border-b border-stone-200 px-4 py-3">
        <h3 id={`${id}-title`} className="font-display text-lg text-stone-900">
          Picks
        </h3>
        <p className="text-sm text-stone-600">
          Marked automatically against the correct option.
          {question.status !== "revealed" && " If the correct option is wrong, choose Edit above: every pick is re-marked."}
        </p>
      </div>
      {answers.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-stone-600">
          {question.status === "open" ? "No picks yet. They appear here as players send them." : "Nobody answered this question."}
        </p>
      ) : (
        <ul className="max-h-[32rem] divide-y divide-stone-100 overflow-y-auto">
          {answers.map((answer) => (
            <li
              key={answer._id}
              className={`grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-3 ${rowTone([answer])}`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-900 wrap-break-word">{answer.userId.name}</p>
                {typeof answer.timeTaken === "number" && (
                  <p className="text-xs text-stone-600">Sent in {formatDuration(answer.timeTaken)}</p>
                )}
              </div>
              <p className="text-sm text-stone-900 wrap-break-word">
                {answer.choice !== null && <span className="font-display">{optionLetter(answer.choice)}. </span>}
                {answer.answerText}
              </p>
              <p
                className={`text-sm font-semibold ${answer.isCorrect ? "text-emerald-800" : "text-laal-700"}`}
              >
                {answer.isCorrect ? `Correct, ${answer.pointsAwarded}` : "Wrong"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Marks a typed-answer question's answers. The same answer from many players
 * is one row, marked in one go; answers matching the key are suggested, but
 * stay to mark until the grader confirms them.
 */
function TextGrading({ question, answers, onGrade, onGradeMany }: Props) {
  const id = useId();
  const [filter, setFilter] = useState<Filter>("pending");
  const [pointsText, setPointsText] = useState(String(question.points ?? DEFAULT_POINTS));
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // After a mark, keep the grader's place: the row that now sits where the marked one was.
  const refocusRef = useRef<number | null>(null);
  const points = parsePoints(pointsText);

  const counts = Object.fromEntries(
    FILTERS.map(({ id: f }) => [f, answers.filter((a) => matches(a, f)).length])
  ) as Record<Filter, number>;
  const groups = groupAnswers(answers, question.matchKeys ?? []);
  // Each row shows, and its buttons mark, only its answers in this view.
  const shown = groups
    .map((g) => ({ ...g, inView: g.answers.filter((a) => matches(a, filter)) }))
    .filter((g) => g.inView.length > 0);
  const suggestedPending = groups.filter((g) => g.suggested).flatMap((g) => g.answers.filter((a) => a.isCorrect === null));

  useEffect(() => {
    const index = refocusRef.current;
    if (index === null) return;
    refocusRef.current = null;
    const section = sectionRef.current;
    const active = document.activeElement;
    // Only if the grader was working here: never pull focus from elsewhere.
    if (!section || (active && active !== document.body && !section.contains(active))) return;
    const rows = section.querySelectorAll<HTMLElement>("[data-group]");
    const row = rows[Math.min(index, rows.length - 1)];
    // With nothing left in view, land on the message that says so.
    const target = row ? row.querySelector<HTMLElement>("[data-primary]") : section.querySelector<HTMLElement>("[data-empty]");
    target?.focus();
  });

  const mark = async (targets: SubmissionItem[], isCorrect: boolean, rowIndex: number | null) => {
    if (busy || targets.length === 0 || (isCorrect && points === null)) return;
    const awarded = isCorrect ? (points ?? 0) : 0;
    setBusy(true);
    try {
      if (targets.length === 1) await onGrade(targets[0], isCorrect, awarded);
      else await onGradeMany(question, targets.map((a) => a._id), isCorrect, awarded);
    } finally {
      refocusRef.current = rowIndex;
      setBusy(false);
    }
  };

  const toggle = (key: string) =>
    setExpanded((all) => {
      const next = new Set(all);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /** J/K move between rows; C and X mark the row (or the player) with focus. */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;
    const key = e.key.toLowerCase();
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-group]") ?? [])];
    const rowIndex = rows.findIndex((r) => r.contains(target));

    if (key === "j" || key === "k") {
      e.preventDefault();
      const next = rowIndex === -1 ? 0 : Math.max(0, Math.min(rows.length - 1, rowIndex + (key === "j" ? 1 : -1)));
      rows[next]?.querySelector<HTMLElement>("[data-primary]")?.focus();
      return;
    }
    if ((key === "c" || key === "x") && rowIndex !== -1) {
      e.preventDefault();
      const group = shown[rowIndex];
      const answerId = target.closest<HTMLElement>("[data-answer]")?.dataset.answer;
      const one = answerId ? group?.answers.find((a) => a._id === answerId) : undefined;
      if (group) mark(one ? [one] : group.inView, key === "c", rowIndex);
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`${id}-title`}
      onKeyDown={handleKeyDown}
      className="overflow-hidden rounded-md border border-stone-200 bg-white"
    >
      <div className="space-y-3 border-b border-stone-200 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id={`${id}-title`} className="font-display text-lg text-stone-900">
            Answers
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <label htmlFor={`${id}-points`} className="text-sm font-semibold text-stone-700">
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
              className="min-h-11 w-20 rounded-sm border border-field px-2.5 text-base font-semibold text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden sm:text-sm"
            />
          </div>
        </div>
        {points === null && (
          <p id={`${id}-points-error`} className="text-right text-sm font-semibold text-laal-700">
            Enter whole points from 0 to {MAX_POINTS_PER_ANSWER}.
          </p>
        )}

        {suggestedPending.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2.5">
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0" />
              {plural(suggestedPending.length, "answer still to mark matches", "answers still to mark match")} the
              answer key.
            </p>
            <button
              type="button"
              onClick={() => mark(suggestedPending, true, 0)}
              disabled={busy || points === null}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-emerald-700 px-4 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:bg-emerald-300 cursor-pointer"
            >
              <Check aria-hidden="true" className="h-4 w-4" />
              Mark {suggestedPending.length === 1 ? "it" : `all ${suggestedPending.length}`} correct
            </button>
          </div>
        )}

        <div role="group" aria-label="Show answers" className="flex flex-wrap gap-1.5">
          {FILTERS.map(({ id: f, label }) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`min-h-10 rounded-sm border px-3 text-sm font-semibold transition cursor-pointer ${
                filter === f
                  ? "border-laal-600 bg-laal-600 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:border-laal-300 hover:text-laal-700"
              }`}
            >
              {label} <span className="tabular-nums">{counts[f]}</span>
            </button>
          ))}
        </div>
        {shown.length > 1 && (
          <p className="hidden text-xs text-stone-600 sm:block">
            Keys: <kbd className="font-semibold">J</kbd> and <kbd className="font-semibold">K</kbd> move between
            answers, <kbd className="font-semibold">C</kbd> marks correct, <kbd className="font-semibold">X</kbd> marks
            wrong.
          </p>
        )}
      </div>

      {shown.length === 0 ? (
        <p data-empty tabIndex={-1} className="px-4 py-8 text-center text-sm text-stone-600 focus:outline-hidden">
          {answers.length === 0
            ? question.status === "open"
              ? "No answers yet. They appear here as players send them."
              : "Nobody answered this question."
            : filter === "pending"
              ? "Every answer is marked."
              : "No answers here."}
        </p>
      ) : (
        <ul ref={listRef} className="max-h-[36rem] divide-y divide-stone-100 overflow-y-auto">
          {shown.map((group, rowIndex) => {
            const { inView } = group;
            const single = inView.length === 1 ? inView[0] : null;
            const allCorrect = inView.every((a) => a.isCorrect === true);
            const allWrong = inView.every((a) => a.isCorrect === false);
            const open = expanded.has(group.key);
            const what = single ? `${single.userId.name}'s answer` : `all ${inView.length} "${group.text}" answers`;
            return (
              <li key={group.key} data-group className={`px-4 py-3 ${rowTone(inView)}`}>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0 space-y-1">
                    <p className="whitespace-pre-line text-base leading-relaxed font-semibold text-stone-900 wrap-break-word sm:text-sm">
                      {group.text}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                      {single ? (
                        <span>
                          <span className="font-semibold text-stone-800">{single.userId.name}</span>
                          {typeof single.timeTaken === "number" && <>, sent in {formatDuration(single.timeTaken)}</>}
                        </span>
                      ) : (
                        <span className="font-semibold text-stone-800">{plural(inView.length, "player", "players")}</span>
                      )}
                      {group.suggested && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-300 bg-white px-1.5 py-0.5 font-semibold text-emerald-800">
                          <Sparkles aria-hidden="true" className="h-3 w-3" />
                          Matches the answer key
                        </span>
                      )}
                      {group.variants.length > 0 && (
                        <span className="wrap-break-word">
                          Also written: {group.variants.slice(0, 3).join(", ")}
                          {group.variants.length > 3 && `, and ${group.variants.length - 3} more`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => mark(inView, false, rowIndex)}
                      disabled={busy}
                      aria-pressed={allWrong}
                      aria-label={`Mark ${what} wrong`}
                      className={markButton(allWrong, "wrong")}
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                      Wrong{!single && ` (${inView.length})`}
                    </button>
                    <button
                      type="button"
                      data-primary
                      onClick={() => mark(inView, true, rowIndex)}
                      disabled={busy || points === null}
                      aria-pressed={allCorrect}
                      aria-label={`Mark ${what} correct${points === null ? "" : `, ${points} points${single ? "" : " each"}`}`}
                      className={markButton(allCorrect, "correct")}
                    >
                      <Check aria-hidden="true" className="h-4 w-4" />
                      {allCorrect && single ? `Correct, ${single.pointsAwarded}` : "Correct"}
                      {!single && ` (${inView.length})`}
                    </button>
                  </div>
                </div>

                {!single && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => toggle(group.key)}
                      aria-expanded={open}
                      className="inline-flex min-h-10 items-center gap-1 rounded-sm text-sm font-semibold text-stone-700 hover:text-laal-700 cursor-pointer"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
                      />
                      {open ? "Hide players" : "Show players"}
                    </button>
                    {open && (
                      <ul className="mt-2 space-y-1.5 border-l-2 border-stone-200 pl-3">
                        {inView.map((answer) => (
                          <li
                            key={answer._id}
                            data-answer={answer._id}
                            className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                          >
                            <p className="min-w-0 text-sm text-stone-800 wrap-break-word">
                              <span className="font-semibold">{answer.userId.name}</span>
                              {answer.answerText.trim() !== group.text && <>: {answer.answerText}</>}
                              {typeof answer.timeTaken === "number" && (
                                <span className="text-stone-600">, {formatDuration(answer.timeTaken)}</span>
                              )}
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => mark([answer], false, rowIndex)}
                                disabled={busy}
                                aria-pressed={answer.isCorrect === false}
                                aria-label={`Mark ${answer.userId.name}'s answer wrong`}
                                className={markButton(answer.isCorrect === false, "wrong")}
                              >
                                <X aria-hidden="true" className="h-4 w-4" />
                                Wrong
                              </button>
                              <button
                                type="button"
                                onClick={() => mark([answer], true, rowIndex)}
                                disabled={busy || points === null}
                                aria-pressed={answer.isCorrect === true}
                                aria-label={`Mark ${answer.userId.name}'s answer correct${points === null ? "" : `, ${points} points`}`}
                                className={markButton(answer.isCorrect === true, "correct")}
                              >
                                <Check aria-hidden="true" className="h-4 w-4" />
                                {answer.isCorrect === true ? `Correct, ${answer.pointsAwarded}` : "Correct"}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Marks one question's answers, or shows the picks of a choice question. */
export default function GradingPanel(props: Props) {
  return props.question.type === "choice" ? (
    <ChoicePicks question={props.question} answers={props.answers} />
  ) : (
    <TextGrading {...props} />
  );
}
