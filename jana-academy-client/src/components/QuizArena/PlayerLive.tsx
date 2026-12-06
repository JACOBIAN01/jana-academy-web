import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Send } from "lucide-react";
import { formatDuration } from "../../utils/timeFormatter";
import QuestionSlate from "./QuestionSlate";
import AnswerResult from "./AnswerResult";
import Leaderboard from "./Leaderboard";
import { sortQuestions } from "./quizOrder";
import type { MyAnswer, QuestionItem, SessionItem } from "./types";

type Props = {
  /** The current quiz, or null when there is none. */
  session: SessionItem | null;
  questions: QuestionItem[];
  myAnswers: MyAnswer[];
  leaderboardVersion: number;
  currentUserId?: string;
  onSubmitAnswer: (question: QuestionItem, text: string) => Promise<boolean>;
  onShowMyAnswers: () => void;
};

function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-md border border-stone-200 bg-white px-6 py-10 text-center">
      <h3 className="font-display text-2xl text-stone-900">{title}</h3>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-stone-600">{children}</div>}
    </div>
  );
}

function AnswerForm({ question, onSubmit }: { question: QuestionItem; onSubmit: Props["onSubmitAnswer"] }) {
  const id = useId();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      if (await onSubmit(question, text.trim())) setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label htmlFor={`${id}-answer`} className="block text-sm font-bold text-stone-800">
        Your answer
      </label>
      <textarea
        id={`${id}-answer`}
        required
        rows={3}
        value={text}
        maxLength={2000}
        onChange={(e) => setText(e.target.value)}
        aria-describedby={`${id}-hint`}
        className="khata w-full rounded-sm border border-field text-base leading-7 text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id={`${id}-hint`} className="text-sm text-stone-600">
          You can send one answer. It can't be changed after you send it.
        </p>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-laal-600 px-6 font-bold text-white transition hover:bg-laal-700 disabled:bg-laal-300 cursor-pointer"
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          {sending ? "Sending…" : "Send answer"}
        </button>
      </div>
    </form>
  );
}

function SentAnswer({ answer }: { answer: MyAnswer }) {
  return (
    <div className="rounded-sm border border-stone-200 bg-stone-50 p-4">
      <p className="text-sm font-semibold text-stone-600">Your answer</p>
      <p className="mt-1 whitespace-pre-line font-semibold leading-relaxed text-stone-900">{answer.answerText}</p>
      {typeof answer.timeTaken === "number" && (
        <p className="mt-2 text-sm text-stone-600">
          Sent {formatDuration(answer.timeTaken)} after the question opened.
        </p>
      )}
    </div>
  );
}

/** The answer, shown the moment the quiz master reveals it. */
function Reveal({ question, answer }: { question: QuestionItem; answer: MyAnswer | undefined }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      className="space-y-4"
    >
      <div className="rounded-sm border-2 border-zari-500 bg-zari-50 px-5 py-4">
        <p className="text-sm font-semibold text-zari-800">Answer</p>
        <p className="mt-1 whitespace-pre-line font-display text-2xl leading-snug text-stone-900">{question.answer}</p>
        {question.explanation && (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-700">{question.explanation}</p>
        )}
      </div>
      {answer && (
        <div className="rounded-sm border border-stone-200 bg-white p-4">
          <p className="text-sm font-semibold text-stone-600">Your answer</p>
          <p className="mt-1 whitespace-pre-line font-semibold text-stone-900">{answer.answerText}</p>
        </div>
      )}
      <AnswerResult answer={answer} />
    </motion.div>
  );
}

/** What a player sees of the current quiz: the question, the reveal, the standings. */
export default function PlayerLive({
  session,
  questions,
  myAnswers,
  leaderboardVersion,
  currentUserId,
  onSubmitAnswer,
  onShowMyAnswers,
}: Props) {
  if (!session) {
    return (
      <Notice title="No quiz is on right now">
        When the next quiz starts, its questions will appear here.
      </Notice>
    );
  }

  if (session.status === "Created") {
    const total = session.totalQuestions ?? 0;
    return (
      <Notice title={`${session.name} starts soon`}>
        <p>
          The quiz master is getting it ready{total > 0 && <>: {total} questions</>}. Stay on this page and the first
          question will appear as soon as it opens.
        </p>
      </Notice>
    );
  }

  if (session.status === "Ended") {
    return (
      <div className="space-y-4">
        <Notice title={`${session.name} has ended`}>
          <p>Thanks for playing. Here are the final standings.</p>
          <button
            type="button"
            onClick={onShowMyAnswers}
            className="mt-4 min-h-11 rounded-sm border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition hover:border-laal-300 hover:text-laal-700 cursor-pointer"
          >
            See your answers
          </button>
        </Notice>
        <Leaderboard
          sessionId={session._id}
          version={leaderboardVersion}
          currentUserId={currentUserId}
          title="Final standings"
        />
      </div>
    );
  }

  const ordered = sortQuestions(questions);
  const current = ordered.find((q) => q._id === session.currentQuestionId);
  if (!current) {
    return (
      <Notice title={`${session.name} has started`}>
        The first question is on its way. It will appear here as soon as it opens.
      </Notice>
    );
  }

  const number = ordered.indexOf(current) + 1;
  const mine = myAnswers.find((a) => a.questionId === current._id);

  return (
    <div className="space-y-5">
      <h3 className="sr-only">{session.name}</h3>
      <QuestionSlate
        number={number}
        total={session.totalQuestions ?? ordered.length}
        points={current.points}
        questionText={current.questionText}
      />

      {current.status === "open" &&
        (mine ? (
          <div className="space-y-3">
            <SentAnswer answer={mine} />
            <p className="text-sm text-stone-600">You'll see if it's right when the answer is revealed.</p>
          </div>
        ) : (
          <AnswerForm key={current._id} question={current} onSubmit={onSubmitAnswer} />
        ))}

      {current.status === "closed" && (
        <div className="space-y-3">
          <p className="font-semibold text-stone-800">Answers are closed. The answer will be revealed soon.</p>
          {mine ? <SentAnswer answer={mine} /> : <p className="text-sm text-stone-600">You didn't answer this one.</p>}
        </div>
      )}

      {current.status === "revealed" && (
        <>
          <Reveal question={current} answer={mine} />
          <Leaderboard
            sessionId={session._id}
            version={leaderboardVersion}
            currentUserId={currentUserId}
            compact
            title={`Standings after question ${number}`}
          />
        </>
      )}
    </div>
  );
}
