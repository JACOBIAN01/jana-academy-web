import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import type { User } from "firebase/auth";
import { api, errorMessage } from "../../utils/api";
import { useUI } from "../../context/UIContext";
import { noteServerTime } from "./serverClock";
import type {
  MyAnswer,
  QuestionItem,
  QuizEvent,
  SessionItem,
  SubmissionItem,
} from "./types";

/** One quiz with its questions, as the signed-in person may see it. */
export type SessionDetails = {
  session: SessionItem;
  questions: QuestionItem[];
  /** Players: their own answers. */
  myAnswers: MyAnswer[];
  /** Staff: every answer, with who sent it. */
  answers: SubmissionItem[];
};

/** The fields a quiz master writes for a question. */
export type QuestionFields = {
  questionText?: string;
  type?: QuestionItem["type"];
  /** Typed answers: the answer key. Choice questions take it from the correct option. */
  answer?: string;
  acceptedAnswers?: string[];
  options?: string[];
  correctOption?: number;
  explanation?: string;
  points?: number;
  /** Seconds to answer; null removes the limit. */
  timeLimit?: number | null;
  /** A new picture (data URL or link), or null to remove it. Left out to keep it. */
  image?: string | null;
  imageAlt?: string;
};

/** What a player sends: typed words, or the option they picked. */
export type AnswerInput = { answerText: string } | { choice: number };

// Leaderboards reload at most this often while marks stream in.
const LEADERBOARD_REFRESH_MS = 1200;

/** Adds or updates a question, keeping fields the event left out (staff keep the answer). */
function upsertQuestion(details: SessionDetails, question: QuestionItem, totalQuestions?: number) {
  const existing = details.questions.find((q) => q._id === question._id);
  const questions = existing
    ? details.questions.map((q) => (q._id === question._id ? { ...q, ...question } : q))
    : [...details.questions, question];
  const total = totalQuestions ?? (details.session.totalQuestions ?? 0) + (existing ? 0 : 1);
  return {
    ...details,
    questions,
    session: {
      ...details.session,
      totalQuestions: total,
      // The question opened last is the one on players' screens.
      currentQuestionId: question.status === "open" ? question._id : details.session.currentQuestionId,
    },
  };
}

type Options = {
  user: User | null;
  /** The signed-in person is known to the server, so requests can go out. */
  ready: boolean;
  onPointsChange: (points: number) => void;
  /** Every live update, after it has been applied (the page shows toasts). */
  onEvent?: (event: QuizEvent) => void;
};

/**
 * Quiz Arena's data: the list of quizzes, the selected quiz's questions and
 * answers, kept current by live updates, and every action on them. Actions
 * resolve to true when the server saved the change, and show its message
 * when it didn't.
 */
export function useQuizArena({ user, ready, onPointsChange, onEvent }: Options) {
  const { addToast } = useUI();
  const API_URL = import.meta.env.VITE_API_URL;

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [sessionsError, setSessionsError] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [details, setDetails] = useState<SessionDetails | null>(null);
  const [detailsError, setDetailsError] = useState(false);
  // Bumped when standings may have changed; leaderboards reload on it.
  const [leaderboardVersion, setLeaderboardVersion] = useState(0);

  // Socket handlers outlive a render, so they read these refs, never state
  // captured in an old closure.
  const selectedRef = useRef<string | null>(null);
  // Viewers follow the current quiz until they pick an older one themselves.
  const followLiveRef = useRef(true);
  // Only the newest request may update the screen.
  const sessionsRequestRef = useRef(0);
  const detailsRequestRef = useRef(0);
  const detailsInFlightRef = useRef(0);
  // A live update arrived while details were loading: the response may be
  // older than the update, so load once more afterwards.
  const detailsDirtyRef = useRef(false);
  const leaderboardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbacksRef = useRef({ onPointsChange, onEvent });

  useEffect(() => {
    callbacksRef.current = { onPointsChange, onEvent };
  });

  const selectSession = (id: string | null) => {
    if (id === selectedRef.current) return;
    selectedRef.current = id;
    detailsRequestRef.current += 1; // drop any response for the old one
    setSelectedSessionId(id);
    setDetails(null);
    setDetailsError(false);
  };

  /** A quiz picked by hand: stay on it unless it is the current one. */
  const pickSession = (id: string) => {
    followLiveRef.current = sessions.some((s) => s._id === id && s.isActive);
    selectSession(id);
  };

  /** Go back to following the current quiz. */
  const followLive = () => {
    followLiveRef.current = true;
    const live = sessions.find((s) => s.isActive);
    if (live) selectSession(live._id);
  };

  const fetchSessions = async () => {
    if (!user) return;
    const requestId = ++sessionsRequestRef.current;
    try {
      const data = await api<SessionItem[]>("/sessions");
      if (requestId !== sessionsRequestRef.current) return;
      setSessions(data);
      setSessionsError(false);

      // Followers move to the current quiz; anyone else keeps their pick
      // unless it no longer exists.
      const current = selectedRef.current;
      const live = data.find((s) => s.isActive);
      if (followLiveRef.current && live) {
        selectSession(live._id);
      } else if (!current || !data.some((s) => s._id === current)) {
        followLiveRef.current = true;
        const fallback = live ?? data[0];
        selectSession(fallback ? fallback._id : null);
      }
    } catch (err) {
      console.error("Failed to load quizzes:", err);
      if (requestId === sessionsRequestRef.current) setSessionsError(true);
    } finally {
      if (requestId === sessionsRequestRef.current) setSessionsLoaded(true);
    }
  };

  const retrySessions = () => {
    setSessionsError(false);
    setSessionsLoaded(false);
    fetchSessions();
  };

  const fetchDetails = async (id: string) => {
    if (!user) return;
    const requestId = ++detailsRequestRef.current;
    detailsInFlightRef.current += 1;
    detailsDirtyRef.current = false;
    try {
      const data = await api<{
        session: SessionItem;
        questions: QuestionItem[];
        myAnswers?: MyAnswer[];
        answers?: SubmissionItem[];
        serverTime?: number;
      }>(`/sessions/${id}`);
      noteServerTime(data.serverTime);
      if (requestId !== detailsRequestRef.current || id !== selectedRef.current) return;
      setDetails({
        session: data.session,
        questions: data.questions,
        myAnswers: data.myAnswers ?? [],
        answers: data.answers ?? [],
      });
      setDetailsError(false);
    } catch (err) {
      console.error("Failed to load the quiz:", err);
      // Shown only while there is nothing on screen for this quiz.
      if (requestId === detailsRequestRef.current && id === selectedRef.current) setDetailsError(true);
    } finally {
      detailsInFlightRef.current -= 1;
      if (detailsDirtyRef.current && detailsInFlightRef.current === 0 && id === selectedRef.current) {
        fetchDetails(id);
      }
    }
  };

  const retryDetails = () => {
    const id = selectedRef.current;
    if (!id) return;
    setDetailsError(false);
    fetchDetails(id);
  };

  /** Applies a change to the selected quiz's details, if `sessionId` is the selected one. */
  const updateDetails = (sessionId: string | null, change: (details: SessionDetails) => SessionDetails) => {
    if (!sessionId || sessionId !== selectedRef.current) return;
    if (detailsInFlightRef.current > 0) detailsDirtyRef.current = true;
    setDetails((d) => (d && d.session._id === sessionId ? change(d) : d));
  };

  const bumpLeaderboard = () => {
    if (leaderboardTimerRef.current) return;
    leaderboardTimerRef.current = setTimeout(() => {
      leaderboardTimerRef.current = null;
      setLeaderboardVersion((v) => v + 1);
    }, LEADERBOARD_REFRESH_MS);
  };

  const handleQuizEvent = (event: QuizEvent) => {
    switch (event.type) {
      case "session-created":
      case "session-started":
      case "session-ended":
      case "session-deleted":
        fetchSessions();
        // Ending a quiz closes its open question and shows every mark.
        if (event.type !== "session-deleted" && event.sessionId === selectedRef.current) {
          fetchDetails(event.sessionId);
        }
        if (event.type === "session-ended") bumpLeaderboard();
        break;
      case "question-updated":
        noteServerTime(event.serverTime);
        updateDetails(event.sessionId, (d) => upsertQuestion(d, event.question, event.totalQuestions));
        if (event.question.status === "revealed") bumpLeaderboard();
        break;
      case "question-deleted":
        updateDetails(event.sessionId, (d) => ({
          ...d,
          questions: d.questions.filter((q) => q._id !== event.questionId),
          session: { ...d.session, totalQuestions: event.totalQuestions },
        }));
        break;
      case "drafts-reordered": {
        const orders = new Map(event.orders.map((o) => [o._id, o.order]));
        updateDetails(event.sessionId, (d) => ({
          ...d,
          questions: d.questions.map((q) => (orders.has(q._id) ? { ...q, order: orders.get(q._id) } : q)),
        }));
        break;
      }
      case "answer-submitted":
        updateDetails(event.sessionId, (d) =>
          d.answers.some((a) => a._id === event.answer._id)
            ? d
            : { ...d, answers: [...d.answers, event.answer] }
        );
        break;
      case "answer-graded":
        updateDetails(event.sessionId ?? selectedRef.current, (d) => ({
          ...d,
          answers: d.answers.map((a) =>
            a._id === event.answerId
              ? { ...a, isCorrect: event.isCorrect, pointsAwarded: event.pointsAwarded }
              : a
          ),
        }));
        bumpLeaderboard();
        break;
      case "my-answer-graded":
        updateDetails(event.sessionId ?? selectedRef.current, (d) => ({
          ...d,
          myAnswers: d.myAnswers.map((a) =>
            a._id === event.answerId
              ? { ...a, isCorrect: event.isCorrect, pointsAwarded: event.pointsAwarded }
              : a
          ),
        }));
        // Keep the Navbar's points total in step with the mark.
        if (typeof event.points === "number") callbacksRef.current.onPointsChange(event.points);
        bumpLeaderboard();
        break;
      case "my-points":
        // Points held back until the end of the quiz now count.
        callbacksRef.current.onPointsChange(event.points);
        break;
    }
    callbacksRef.current.onEvent?.(event);
  };

  // Live updates.
  useEffect(() => {
    if (!ready || !user) return;

    const socket = io(API_URL.replace("/api/v1", ""), {
      transports: ["websocket", "polling"],
      // Runs on every connection attempt, so reconnects send a fresh token.
      auth: (cb) => {
        user.getIdToken().then(
          (token) => cb({ token }),
          () => cb({})
        );
      },
    });

    let hasJoined = false;
    // Socket.IO drops room membership on reconnect, so join on every connect.
    const joinQuizArena = () => {
      socket.emit("join-quiz-arena", (reply?: { ok: boolean }) => {
        if (!reply?.ok) return;
        if (hasJoined) {
          // Reconnected: reload whatever changed while we were offline.
          fetchSessions();
          const id = selectedRef.current;
          if (id) fetchDetails(id);
          bumpLeaderboard();
        }
        hasJoined = true;
      });
    };

    socket.on("connect", joinQuizArena);
    socket.on("connect_error", (err) => {
      console.warn("Quiz Arena live updates unavailable:", err.message);
    });
    socket.on("quiz-event", handleQuizEvent);

    return () => {
      socket.off();
      socket.disconnect();
    };
    // The handlers read the selection from refs, so they never go stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user, API_URL]);

  useEffect(() => {
    if (ready) fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  useEffect(() => {
    if (ready && selectedSessionId) fetchDetails(selectedSessionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user, selectedSessionId]);

  useEffect(
    () => () => {
      if (leaderboardTimerRef.current) clearTimeout(leaderboardTimerRef.current);
    },
    []
  );

  /** Sends a change to the server; null (after a toast) when it failed. */
  const send = async <T>(path: string, options: Parameters<typeof api>[1], failure: string) => {
    try {
      return await api<T>(path, options);
    } catch (err) {
      addToast(errorMessage(err, failure), "error");
      return null;
    }
  };

  const createSession = async (name: string) => {
    const data = await send<{ session: SessionItem }>(
      "/sessions",
      { method: "POST", body: { name } },
      "Failed to create the quiz"
    );
    if (!data) return false;
    followLiveRef.current = true;
    selectSession(data.session._id);
    await fetchSessions();
    return true;
  };

  /** Starts or ends a quiz. */
  const changeSession = async (id: string, action: "start" | "end") => {
    const data = await send(
      `/sessions/${id}/${action}`,
      { method: "POST" },
      action === "start" ? "Failed to start the quiz" : "Failed to end the quiz"
    );
    if (!data) return false;
    await fetchSessions();
    if (selectedRef.current === id) await fetchDetails(id);
    return true;
  };

  const deleteSession = async (id: string) => {
    const data = await send(`/sessions/${id}`, { method: "DELETE" }, "Failed to delete the quiz");
    if (!data) return false;
    // fetchSessions then selects the next quiz to show.
    if (selectedRef.current === id) selectSession(null);
    await fetchSessions();
    return true;
  };

  const addQuestion = async (sessionId: string, fields: QuestionFields, open: boolean) => {
    const data = await send<{ question: QuestionItem }>(
      `/sessions/${sessionId}/questions`,
      { method: "POST", body: { ...fields, open } },
      open ? "Failed to open the question" : "Failed to add the question"
    );
    if (!data) return false;
    updateDetails(sessionId, (d) => upsertQuestion(d, data.question));
    return true;
  };

  const updateQuestion = async (question: QuestionItem, fields: QuestionFields) => {
    const data = await send<{ question: QuestionItem }>(
      `/questions/${question._id}`,
      { method: "PATCH", body: fields },
      "Failed to save the question"
    );
    if (!data) return false;
    updateDetails(question.sessionId, (d) => upsertQuestion(d, data.question, d.session.totalQuestions));
    return true;
  };

  const deleteQuestion = async (question: QuestionItem) => {
    const data = await send(`/questions/${question._id}`, { method: "DELETE" }, "Failed to delete the question");
    if (!data) return false;
    updateDetails(question.sessionId, (d) => ({
      ...d,
      questions: d.questions.filter((q) => q._id !== question._id),
      session: { ...d.session, totalQuestions: Math.max(0, (d.session.totalQuestions ?? 1) - 1) },
    }));
    return true;
  };

  const moveQuestion = async (question: QuestionItem, direction: "up" | "down") => {
    const data = await send<{ orders: { _id: string; order: number }[] }>(
      `/questions/${question._id}/move`,
      { method: "POST", body: { direction } },
      "Failed to move the question"
    );
    if (!data) return false;
    const orders = new Map(data.orders.map((o) => [o._id, o.order]));
    updateDetails(question.sessionId, (d) => ({
      ...d,
      questions: d.questions.map((q) => (orders.has(q._id) ? { ...q, order: orders.get(q._id) } : q)),
    }));
    return true;
  };

  /** Moves a question along the loop: open, close answers, reveal the answer. */
  const stepQuestion = async (question: QuestionItem, step: "open" | "close" | "reveal") => {
    const failures = {
      open: "Failed to open the question",
      close: "Failed to close answers",
      reveal: "Failed to reveal the answer",
    };
    const data = await send<{ question: QuestionItem }>(
      `/questions/${question._id}/${step}`,
      { method: "POST" },
      failures[step]
    );
    if (!data) return false;
    updateDetails(question.sessionId, (d) => upsertQuestion(d, data.question, d.session.totalQuestions));
    return true;
  };

  const submitAnswer = async (question: QuestionItem, input: AnswerInput) => {
    const data = await send<{ answer: MyAnswer }>(
      "/question/answers",
      { method: "POST", body: { questionId: question._id, ...input } },
      "Failed to send your answer"
    );
    if (!data) return false;
    updateDetails(question.sessionId, (d) => ({
      ...d,
      myAnswers: [...d.myAnswers.filter((a) => a.questionId !== question._id), data.answer],
    }));
    return true;
  };

  const gradeAnswer = async (answer: SubmissionItem, isCorrect: boolean, points: number) => {
    const data = await send<{ answer: SubmissionItem }>(
      `/admin/answers/${answer._id}/grade`,
      { method: "PATCH", body: { isCorrect, points } },
      "Failed to mark the answer"
    );
    if (!data) return false;
    const { isCorrect: correct, pointsAwarded } = data.answer;
    updateDetails(selectedRef.current, (d) => ({
      ...d,
      answers: d.answers.map((a) => (a._id === answer._id ? { ...a, isCorrect: correct, pointsAwarded } : a)),
    }));
    bumpLeaderboard();
    return true;
  };

  /**
   * Marks several of a question's answers at once (a group of the same
   * answer). Answers someone else re-marked meanwhile are left as they are.
   */
  const gradeAnswers = async (question: QuestionItem, answerIds: string[], isCorrect: boolean, points: number) => {
    const data = await send<{ answers: { _id: string; isCorrect: boolean; pointsAwarded: number }[]; skipped: number }>(
      `/questions/${question._id}/grade`,
      { method: "POST", body: { answerIds, isCorrect, points } },
      "Failed to mark the answers"
    );
    if (!data) return false;
    const marks = new Map(data.answers.map((a) => [a._id, a]));
    updateDetails(question.sessionId, (d) => ({
      ...d,
      answers: d.answers.map((a) => {
        const mark = marks.get(a._id);
        return mark ? { ...a, isCorrect: mark.isCorrect, pointsAwarded: mark.pointsAwarded } : a;
      }),
    }));
    if (data.skipped > 0) {
      addToast(
        `${data.skipped} ${data.skipped === 1 ? "answer was" : "answers were"} changed by someone else meanwhile and left as they are.`,
        "info"
      );
    }
    bumpLeaderboard();
    return true;
  };

  return {
    sessions,
    sessionsLoaded,
    sessionsError,
    retrySessions,
    selectedSessionId,
    details,
    detailsError,
    retryDetails,
    leaderboardVersion,
    pickSession,
    followLive,
    createSession,
    startSession: (id: string) => changeSession(id, "start"),
    endSession: (id: string) => changeSession(id, "end"),
    deleteSession,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    moveQuestion,
    openQuestion: (question: QuestionItem) => stepQuestion(question, "open"),
    closeQuestion: (question: QuestionItem) => stepQuestion(question, "close"),
    revealQuestion: (question: QuestionItem) => stepQuestion(question, "reveal"),
    submitAnswer,
    gradeAnswer,
    gradeAnswers,
  };
}

export type QuizArenaData = ReturnType<typeof useQuizArena>;
