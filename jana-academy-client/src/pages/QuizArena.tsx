import { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";

import Navbar from "../components/Navbar/Navbar";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import { useAuth } from "../Auth/AuthProvider";
import { getLiveIndianTime } from "../utils/timeFormatter";
import QuizArenaSidebar, { type SessionItem } from "../components/QuizArena/QuizArenaSidebar";
import SessionCreator from "../components/QuizArena/SessionCreator";
import ActiveQuestionCard, { type QuestionItem, type AnswerItem } from "../components/QuizArena/ActiveQuestionCard";
import GradingPanel, { type SubmissionItem } from "../components/QuizArena/GradingPanel";
import SessionPrintReport from "../components/QuizArena/SessionPrintReport";
import QuestionsArchive from "../components/QuizArena/QuestionsArchive";
import { Clock, Layers, Zap, Archive, HelpCircle, Inbox, BellRing, PartyPopper } from "lucide-react";
import { motion } from "framer-motion";
import { useUI } from "../context/UIContext";
import { api, errorMessage } from "../utils/api";

/** Events the server sends on "quiz-event" (see server Realtime/quizArena.js). */
type QuizEvent =
  | {
      type: "session-created" | "session-started" | "session-ended" | "session-deleted";
      sessionId: string;
    }
  | { type: "question-released"; sessionId: string; question: QuestionItem }
  // Staff only.
  | {
      type: "answer-submitted" | "answer-graded";
      sessionId: string | null;
      questionId: string;
      answerId: string;
    }
  // Only the student whose answer was graded.
  | {
      type: "my-answer-graded";
      sessionId: string | null;
      questionId: string;
      answerId: string;
      isCorrect: boolean;
      pointsAwarded: number;
      // The student's new streak total, present when it changed.
      points?: number;
    };

// While answers stream in, graders refresh at most once per this window.
const STAFF_REFRESH_DELAY_MS = 1000;

type ArenaTab = "sessions" | "workspace" | "archive";

export default function QuizArena() {
  const { user, role, loading: authLoading, setPoints } = useAuth();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionItem | null>(null);
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuestionItem | null>(null);
  const [userAnswer, setUserAnswer] = useState<AnswerItem | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [sessionAnswers, setSessionAnswers] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentIST, setCurrentIST] = useState(getLiveIndianTime());
  // The tab picked by hand; until then, see activeTab below.
  const [pickedTab, setPickedTab] = useState<ArenaTab | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "correct" | "incorrect">("all");
  // Points for a correct answer, as the grader typed them.
  const [pointsText, setPointsText] = useState("10");
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  // The last session list request failed (shown only while there is no list).
  const [sessionsError, setSessionsError] = useState(false);
  const { addToast, confirm } = useUI();

  const API_URL = import.meta.env.VITE_API_URL;
  const isQuizMasterOrAdmin = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";
  // Requests made before the user is synced with the server would fail.
  const isReady = !!user && !authLoading;
  // Players open on the live question; quiz staff on their session controls.
  const activeTab: ArenaTab = pickedTab ?? (isQuizMasterOrAdmin ? "sessions" : "workspace");

  // Socket handlers and timers outlive a render, so they read the selection
  // from these refs, never from state captured in an old closure. Only
  // selectSession/selectQuestion change the selection, keeping both in step.
  const selectedSessionIdRef = useRef<string | null>(null);
  const selectedQuestionIdRef = useRef<string | null>(null);
  // Only the newest request may update the screen; older responses are dropped.
  const sessionsRequestRef = useRef(0);
  const detailsRequestRef = useRef(0);
  const detailsInFlightRef = useRef(0);
  // Coalesces bursts of events into one refresh and one toast.
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshNeededRef = useRef(false);
  const newSubmissionsRef = useRef(0);
  // Session whose PDF should print once its details have loaded.
  const pendingExportRef = useRef<string | null>(null);
  // A release arrives twice for the releaser (POST response and event).
  const lastReleasedIdRef = useRef<string | null>(null);
  // Viewers follow the live session until they pick an older one themselves.
  const followLiveRef = useRef(true);
  // Picking a session or question switches to the workspace tab, which removes
  // the button just pressed; focus then goes to the workspace's heading.
  const workspaceHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusWorkspaceRef = useRef(false);

  useEffect(() => {
    if (activeTab !== "workspace" || !focusWorkspaceRef.current) return;
    focusWorkspaceRef.current = false;
    workspaceHeadingRef.current?.focus();
  }, [activeTab]);

  // Clock tick in IST
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIST(getLiveIndianTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const clearSessionDetails = () => {
    setSelectedSession(null);
    setAllQuestions([]);
    setQuestion(null);
    setUserAnswer(null);
    setSubmissions([]);
    setSessionAnswers([]);
  };

  const selectSession = (id: string | null) => {
    if (id === selectedSessionIdRef.current) return;
    if (pendingExportRef.current !== id) pendingExportRef.current = null;
    selectedSessionIdRef.current = id;
    selectedQuestionIdRef.current = null;
    setSelectedSessionId(id);
    setSelectedQuestionId(null);
    if (!id) {
      detailsRequestRef.current += 1; // drop any in-flight details
      clearSessionDetails();
      setLoading(false);
    }
  };

  const selectQuestion = (id: string | null) => {
    selectedQuestionIdRef.current = id;
    setSelectedQuestionId(id);
  };

  const openWorkspace = () => {
    focusWorkspaceRef.current = true;
    setPickedTab("workspace");
  };

  /** A session picked by hand: stay on it unless it is the live one. */
  const pickSession = (id: string) => {
    followLiveRef.current = sessions.some((s) => s._id === id && s.isActive);
    selectSession(id);
  };

  const fetchSessions = async () => {
    if (!user) return;
    const requestId = ++sessionsRequestRef.current;
    try {
      const data = await api<SessionItem[]>("/sessions");
      if (requestId !== sessionsRequestRef.current) return;
      setSessions(data);
      setSessionsError(false);

      // Followers move to the live session. Anyone else keeps their pick
      // unless it no longer exists.
      const current = selectedSessionIdRef.current;
      const live = data.find((s) => s.isActive);
      if (followLiveRef.current && live) {
        selectSession(live._id);
      } else if (!current || !data.some((s) => s._id === current)) {
        followLiveRef.current = true;
        const fallback = live ?? data[0];
        selectSession(fallback ? fallback._id : null);
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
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

  const fetchSessionDetails = async (id: string, questionId: string | null, isSoftRefresh = false) => {
    if (!user) return;
    const requestId = ++detailsRequestRef.current;
    detailsInFlightRef.current += 1;
    if (!isSoftRefresh) setLoading(true);
    try {
      const query = questionId ? `?questionId=${encodeURIComponent(questionId)}` : "";
      const data = await api<{
        session: SessionItem;
        allQuestions?: QuestionItem[];
        question: QuestionItem | null;
        userAnswer?: AnswerItem | null;
        submissions?: SubmissionItem[];
        sessionAnswers?: SubmissionItem[];
      }>(`/sessions/${id}${query}`);
      // Drop the response if a newer request started or the viewer moved on.
      if (requestId !== detailsRequestRef.current || id !== selectedSessionIdRef.current) return;
      setSelectedSession(data.session);
      setAllQuestions(data.allQuestions || []);
      setQuestion(data.question);
      setUserAnswer(data.userAnswer || null);
      setSubmissions(data.submissions || []);
      setSessionAnswers(data.sessionAnswers || []);
    } catch (err) {
      console.error("Failed to load session details:", err);
      if (!isSoftRefresh && requestId === detailsRequestRef.current) {
        if (pendingExportRef.current === id) pendingExportRef.current = null;
        addToast("Could not load this session. Please try again.", "error");
      }
    } finally {
      detailsInFlightRef.current -= 1;
      if (requestId === detailsRequestRef.current) setLoading(false);
    }
  };

  /**
   * Refresh the selected session's details after a short delay. Calls in the
   * meantime are merged, so a burst of 50 submissions costs one request.
   */
  const scheduleRefresh = (refreshDetails: boolean) => {
    if (refreshDetails) refreshNeededRef.current = true;
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;

      const count = newSubmissionsRef.current;
      newSubmissionsRef.current = 0;
      if (count === 1) {
        addToast("A student has submitted their response!", "info", Inbox);
      } else if (count > 1) {
        addToast(`${count} new responses received!`, "info", Inbox);
      }

      const id = selectedSessionIdRef.current;
      if (refreshNeededRef.current && id) {
        fetchSessionDetails(id, selectedQuestionIdRef.current, true);
      }
      refreshNeededRef.current = false;
    }, STAFF_REFRESH_DELAY_MS);
  };

  /** Show a newly released question of the selected session. */
  const applyReleasedQuestion = (released: QuestionItem) => {
    if (lastReleasedIdRef.current === released._id) return;
    lastReleasedIdRef.current = released._id;
    if (selectedQuestionIdRef.current) {
      // The viewer is on an older question: jump to the live one.
      selectQuestion(null);
      return;
    }
    if (detailsInFlightRef.current > 0) {
      // A response already in flight could overwrite the update; reload instead.
      scheduleRefresh(true);
      return;
    }
    setAllQuestions((prev) => [
      released,
      ...prev.filter((q) => q._id !== released._id).map((q) => ({ ...q, isActive: false })),
    ]);
    setQuestion(released);
    setUserAnswer(null);
    setSubmissions([]);
  };

  const handleQuizEvent = (event: QuizEvent) => {
    const selectedId = selectedSessionIdRef.current;
    const isSelected = !!selectedId && event.sessionId === selectedId;

    switch (event.type) {
      case "session-created":
      case "session-started":
      case "session-ended":
      case "session-deleted":
        fetchSessions();
        if (isSelected && selectedId && event.type !== "session-deleted") {
          fetchSessionDetails(selectedId, selectedQuestionIdRef.current, true);
        }
        break;
      case "question-released":
        addToast("A new question has been released!", "info", BellRing);
        if (isSelected) applyReleasedQuestion(event.question);
        break;
      case "answer-submitted":
        newSubmissionsRef.current += 1;
        scheduleRefresh(isSelected);
        break;
      case "answer-graded":
        if (isSelected) scheduleRefresh(true);
        break;
      case "my-answer-graded": {
        const { answerId, isCorrect, pointsAwarded, points } = event;
        setUserAnswer((prev) =>
          prev && prev._id === answerId ? { ...prev, isCorrect, pointsAwarded } : prev
        );
        // Keep the Navbar's streak total (the flame) in step with the grade.
        if (typeof points === "number") setPoints(points);
        if (isCorrect) {
          addToast(`Your answer was correct! +${pointsAwarded} points`, "success", PartyPopper);
        } else {
          addToast("Your answer was marked incorrect.", "info");
        }
        break;
      }
    }
  };

  // WebSocket real-time synchronization
  useEffect(() => {
    if (!isReady || !user) return;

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
          const id = selectedSessionIdRef.current;
          if (id) fetchSessionDetails(id, selectedQuestionIdRef.current, true);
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
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
    // The handlers read the selection from refs, so they never go stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, user, API_URL]);

  useEffect(() => {
    if (isReady) {
      fetchSessions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, user]);

  useEffect(() => {
    if (isReady && selectedSessionId) {
      fetchSessionDetails(selectedSessionId, selectedQuestionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, user, selectedSessionId, selectedQuestionId]);

  // Print once the exported session's details are on screen.
  useEffect(() => {
    const target = pendingExportRef.current;
    if (!target || loading || selectedSession?._id !== target) return;
    pendingExportRef.current = null;
    window.print();
  }, [loading, selectedSession]);

  const handleExportSession = (session: SessionItem) => {
    pendingExportRef.current = session._id;
    if (selectedSessionIdRef.current !== session._id) {
      // Stay on this session while it loads; the print effect then prints it.
      followLiveRef.current = session.isActive;
      selectSession(session._id);
    } else if (!loading && selectedSession?._id === session._id) {
      pendingExportRef.current = null;
      window.print();
    } else if (!loading) {
      // Selected but never loaded (an earlier load failed): load it again.
      fetchSessionDetails(session._id, selectedQuestionIdRef.current);
    }
  };

  // These resolve to true when the server saved the change, so forms keep
  // what was typed when it did not.
  const handleCreateSession = async (name: string) => {
    try {
      if (!user) return false;
      const data = await api<{ session: SessionItem }>("/sessions", {
        method: "POST",
        body: { name },
      });
      followLiveRef.current = true;
      selectSession(data.session._id);
      await fetchSessions();
      return true;
    } catch (err) {
      addToast(errorMessage(err, "Failed to create session"), "error");
      return false;
    }
  };

  const handleStartSession = async (id: string) => {
    try {
      if (!user) return;
      await api(`/sessions/${id}/start`, { method: "POST" });
      await fetchSessions();
      if (selectedSessionIdRef.current === id) {
        await fetchSessionDetails(id, selectedQuestionIdRef.current, true);
      }
    } catch (err) {
      addToast(errorMessage(err, "Failed to start session"), "error");
    }
  };

  const handleEndSession = async (id: string) => {
    try {
      if (!user) return;
      await api(`/sessions/${id}/end`, { method: "POST" });
      await fetchSessions();
      if (selectedSessionIdRef.current === id) {
        await fetchSessionDetails(id, selectedQuestionIdRef.current, true);
      }
    } catch (err) {
      addToast(errorMessage(err, "Failed to end session"), "error");
    }
  };

  const handleReleaseQuestion = async (text: string) => {
    try {
      const sessionId = selectedSessionIdRef.current;
      if (!sessionId || !user) return false;
      const data = await api<{ question: QuestionItem }>(`/sessions/${sessionId}/question`, {
        method: "POST",
        body: { questionText: text },
      });
      // The "question-released" event does the same; applying it twice is harmless.
      if (selectedSessionIdRef.current === sessionId) applyReleasedQuestion(data.question);
      return true;
    } catch (err) {
      addToast(errorMessage(err, "Failed to release question"), "error");
      return false;
    }
  };

  const handleSubmitAnswer = async (text: string) => {
    try {
      if (!question || !user) return false;
      const data = await api<{ answer: AnswerItem }>("/question/answers", {
        method: "POST",
        body: { questionId: question._id, answerText: text },
      });
      setUserAnswer(data.answer);
      // A refresh already in flight would show the form again; follow it up.
      if (detailsInFlightRef.current > 0) scheduleRefresh(true);
      return true;
    } catch (err) {
      addToast(errorMessage(err, "Failed to submit answer"), "error");
      return false;
    }
  };

  const handleGradeAnswer = async (answerId: string, isCorrect: boolean, points: number) => {
    try {
      if (!user) return;
      const { answer } = await api<{ answer: SubmissionItem }>(`/admin/answers/${answerId}/grade`, {
        method: "PATCH",
        body: { isCorrect, points },
      });
      // Show the grade right away; the "answer-graded" event refreshes the rest.
      const replace = (list: SubmissionItem[]) =>
        list.map((s) => (s._id === answer._id ? { ...s, ...answer } : s));
      setSubmissions(replace);
      setSessionAnswers(replace);
    } catch (err) {
      addToast(errorMessage(err, "Failed to grade answer"), "error");
    }
  };

  const handleDeleteSession = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete Session?",
      message:
        "This will permanently delete this session with all its questions and answers, and take the points students earned in it off their totals. This cannot be undone.",
      variant: "danger",
      confirmLabel: "Yes, Delete",
    });
    if (!isConfirmed) return;
    try {
      if (!user) return;
      await api(`/sessions/${id}`, { method: "DELETE" });
      // fetchSessions then selects the next session to show.
      if (selectedSessionIdRef.current === id) selectSession(null);
      await fetchSessions();
      addToast("Session deleted successfully.", "success");
    } catch (err) {
      addToast(errorMessage(err, "Failed to delete session"), "error");
    }
  };

  if (authLoading) {
    return <ProfileLoader />;
  }

  if (!user) {
    return <AskSignIn />;
  }

  const activeSessionItem = sessions.find((s) => s.isActive) || null;
  // Without a list there is nothing to show, so say it failed instead of "no session".
  const sessionsFailed = sessionsError && sessions.length === 0;
  const sessionsLoadError = (
    <div className="bg-white border border-stone-200 rounded-md p-8 text-center">
      <h3 className="text-lg font-bold text-stone-900 mb-2">Couldn't load quiz sessions</h3>
      <p className="text-sm text-stone-500 max-w-sm mx-auto font-medium mb-4">
        Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={retrySessions}
        className="inline-flex items-center gap-2 bg-laal-600 hover:bg-laal-700 text-white font-bold px-5 py-2.5 rounded-sm transition cursor-pointer"
      >
        Try again
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar hidden when exporting to PDF. The wrapper is what sticks:
          the bar inside can only stick within its parent. */}
      <div className="print:hidden sticky top-0 z-50">
        <Navbar user={user} />
      </div>

      <main id="main" className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 flex flex-col gap-6 print:py-0 print:px-0">

        {/* Universal Tab Selector Bar (Desktop & Mobile) */}
        <div className="border-b border-stone-200 print:hidden">
          <div className="flex items-stretch">
            {([
              { id: "sessions", label: "Sessions", icon: <Layers className="w-4 h-4" /> },
              { id: "workspace", label: "Live Workspace", icon: <Zap className="w-4 h-4" /> },
              { id: "archive", label: "Questions Archive", icon: <Archive className="w-4 h-4" /> },
            ] satisfies { id: ArenaTab; label: string; icon: React.ReactNode }[]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPickedTab(tab.id)}
                aria-current={activeTab === tab.id ? "true" : undefined}
                // Icon above the label on phones, so all three fit at 320px.
                className={`relative flex-1 sm:flex-none flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-h-12 -mb-px border-b-[3px] border-transparent py-2 px-2 sm:px-5 text-sm font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-laal-500 ${
                  activeTab === tab.id ? "text-laal-700" : "text-stone-600 hover:text-laal-700"
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
                {/* The red underline slides over to the tab that was picked. */}
                {activeTab === tab.id && (
                  <motion.span
                    layoutId="arena-tab-underline"
                    transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                    className="absolute inset-x-0 -bottom-[3px] h-[3px] bg-laal-600"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Tabbed Workspace Content */}
        <div className="print:hidden">
          {activeTab === "sessions" && (
            <div className="animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {sessionsFailed ? (
                  sessionsLoadError
                ) : (
                  <QuizArenaSidebar
                    sessions={sessions}
                    selectedSessionId={selectedSessionId}
                    onSelectSession={(id) => {
                      pickSession(id);
                      openWorkspace();
                    }}
                    onDeleteSession={handleDeleteSession}
                    onExportSession={handleExportSession}
                    role={role}
                  />
                )}

                {isQuizMasterOrAdmin && (
                  <SessionCreator
                    activeSession={activeSessionItem}
                    onCreateSession={handleCreateSession}
                    onStartSession={handleStartSession}
                    onEndSession={handleEndSession}
                    isQuizMasterOrAdmin={isQuizMasterOrAdmin}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === "workspace" && (
            <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
              <h2 ref={workspaceHeadingRef} tabIndex={-1} className="sr-only">
                Live Workspace
              </h2>
              {/* IST Clock Badge — top-right corner of workspace */}
              <div className="flex justify-end">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-laal-600 text-white rounded-sm font-bold text-xs ">
                  <Clock className="w-3.5 h-3.5 animate-pulse-brief text-laal-200" />
                  <span>{currentIST} IST</span>
                </div>
              </div>
              {sessionsFailed ? (
                sessionsLoadError
              ) : !sessionsLoaded || (loading && !selectedSession) ? (
                <div className="relative overflow-hidden rounded-md bg-white border border-stone-200 p-8 text-center animate-pulse">
                  <div className="h-6 w-1/3 bg-laal-50 rounded-md mx-auto mb-4" />
                  <div className="h-4 w-1/2 bg-laal-50 rounded-md mx-auto mb-6" />
                  <div className="w-full aspect-video rounded-md bg-laal-50" />
                </div>
              ) : !selectedSession ? (
                <div className="bg-white border border-stone-200 rounded-md p-8 text-center">
                  <HelpCircle className="w-12 h-12 text-laal-300 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-stone-900 mb-2">No Session is Active Now</h3>
                  <p className="text-sm text-stone-500 max-w-sm mx-auto font-medium">
                    Please check back later or select an active session from the "Sessions" tab.
                  </p>
                </div>
              ) : loading ? (
                <div className="relative overflow-hidden rounded-md bg-white border border-stone-200 p-8 text-center animate-pulse">
                  <div className="h-6 w-1/3 bg-laal-50 rounded-md mx-auto mb-4" />
                  <div className="h-4 w-1/2 bg-laal-50 rounded-md mx-auto mb-6" />
                  <div className="w-full aspect-video rounded-md bg-laal-50" />
                </div>
              ) : (
                <>
                  <ActiveQuestionCard
                    session={selectedSession}
                    question={question}
                    userAnswer={userAnswer}
                    isQuizMasterOrAdmin={isQuizMasterOrAdmin}
                    onReleaseQuestion={handleReleaseQuestion}
                    onSubmitAnswer={handleSubmitAnswer}
                  />

                  {isQuizMasterOrAdmin && (
                    <GradingPanel
                      session={selectedSession}
                      question={question}
                      submissions={submissions}
                      filter={filter}
                      pointsText={pointsText}
                      onPointsTextChange={setPointsText}
                      onGradeAnswer={handleGradeAnswer}
                    />
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === "archive" && (
            <div className="max-w-xl mx-auto animate-fade-in">
              <QuestionsArchive
                showStaffStats={isQuizMasterOrAdmin}
                questions={allQuestions}
                selectedQuestionId={question?._id || null}
                sessionAnswers={sessionAnswers}
                filter={filter}
                setFilter={setFilter}
                onSelectQuestion={(id) => {
                  selectQuestion(id);
                  openWorkspace();
                }}
              />
            </div>
          )}
        </div>

        {/* Session scorecard, only visible when printing ("Export PDF Report") */}
        {isQuizMasterOrAdmin && selectedSession && (
          <div className="hidden print:block">
            <SessionPrintReport
              session={selectedSession}
              allQuestions={allQuestions}
              sessionAnswers={sessionAnswers}
            />
          </div>
        )}
      </main>


    </div>
  );
}
