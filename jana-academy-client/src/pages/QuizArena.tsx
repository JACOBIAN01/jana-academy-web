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
import { Clock, Layers, Zap, Archive, HelpCircle } from "lucide-react";
import { useUI } from "../context/UIContext";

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
  const [activeTab, setActiveTab] = useState<"sessions" | "workspace" | "archive">("sessions");
  const [filter, setFilter] = useState<"all" | "pending" | "correct" | "incorrect">("all");
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const { addToast, confirm } = useUI();

  const API_URL = import.meta.env.VITE_API_URL;
  const isQuizMasterOrAdmin = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";
  // Requests made before the user is synced with the server would fail.
  const isReady = !!user && !authLoading;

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

  /** A session picked by hand: stay on it unless it is the live one. */
  const pickSession = (id: string) => {
    followLiveRef.current = sessions.some((s) => s._id === id && s.isActive);
    selectSession(id);
  };

  const fetchSessions = async () => {
    if (!user) return;
    const requestId = ++sessionsRequestRef.current;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const data: SessionItem[] = await res.json();
      if (requestId !== sessionsRequestRef.current) return;
      setSessions(data);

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
    } finally {
      setSessionsLoaded(true);
    }
  };

  const fetchSessionDetails = async (id: string, questionId: string | null, isSoftRefresh = false) => {
    if (!user) return;
    const requestId = ++detailsRequestRef.current;
    detailsInFlightRef.current += 1;
    if (!isSoftRefresh) setLoading(true);
    try {
      const token = await user.getIdToken();
      const query = questionId ? `?questionId=${encodeURIComponent(questionId)}` : "";
      const res = await fetch(`${API_URL}/api/v1/sessions/${id}${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const data = await res.json();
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
        addToast("📩 A student has submitted their response!", "info");
      } else if (count > 1) {
        addToast(`📩 ${count} new responses received!`, "info");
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
        addToast("🔔 A new question has been released!", "info");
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
        // Keep the Navbar's 🔥 streak total in step with the grade.
        if (typeof points === "number") setPoints(points);
        if (isCorrect) {
          addToast(`🎉 Your answer was correct! +${pointsAwarded} points`, "success");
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

  const handleCreateSession = async (name: string) => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const data = await res.json();
        followLiveRef.current = true;
        selectSession(data.session._id);
        await fetchSessions();
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to create session");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleStartSession = async (id: string) => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${id}/start`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await fetchSessions();
        if (selectedSessionIdRef.current === id) {
          await fetchSessionDetails(id, selectedQuestionIdRef.current, true);
        }
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to start session");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleEndSession = async (id: string) => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${id}/end`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await fetchSessions();
        if (selectedSessionIdRef.current === id) {
          await fetchSessionDetails(id, selectedQuestionIdRef.current, true);
        }
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to end session");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleReleaseQuestion = async (text: string) => {
    try {
      const sessionId = selectedSessionIdRef.current;
      if (!sessionId || !user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${sessionId}/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ questionText: text }),
      });
      if (res.ok) {
        const data = await res.json();
        // The "question-released" event does the same; applying it twice is harmless.
        if (selectedSessionIdRef.current === sessionId) applyReleasedQuestion(data.question);
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to release question");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleSubmitAnswer = async (text: string) => {
    try {
      if (!question || !user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/question/answers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questionId: question._id,
          answerText: text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setUserAnswer(data.answer);
        // A refresh already in flight would show the form again; follow it up.
        if (detailsInFlightRef.current > 0) scheduleRefresh(true);
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to submit answer");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleGradeAnswer = async (answerId: string, isCorrect: boolean, points: number) => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/admin/answers/${answerId}/grade`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isCorrect, points }),
      });
      if (res.ok) {
        // Show the grade right away; the "answer-graded" event refreshes the rest.
        const { answer } = (await res.json()) as { answer: SubmissionItem };
        const replace = (list: SubmissionItem[]) =>
          list.map((s) => (s._id === answer._id ? { ...s, ...answer } : s));
        setSubmissions(replace);
        setSessionAnswers(replace);
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to grade answer");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  const handleDeleteSession = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete Session?",
      message: "This will permanently delete this session and all its associated questions and answers. This cannot be undone.",
      variant: "danger",
      confirmLabel: "Yes, Delete",
    });
    if (!isConfirmed) return;
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        // fetchSessions then selects the next session to show.
        if (selectedSessionIdRef.current === id) selectSession(null);
        await fetchSessions();
        addToast("Session deleted successfully.", "success");
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to delete session");
      }
    } catch (err) {
      const error = err as Error;
      addToast(error.message, "error");
    }
  };

  if (authLoading) {
    return <ProfileLoader />;
  }

  if (!user) {
    return <AskSignIn />;
  }

  const activeSessionItem = sessions.find((s) => s.isActive) || null;

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-b from-rose-50 via-white to-pink-50 print:bg-white print:from-white print:to-white">
      {/* Navbar hidden when exporting to PDF */}
      <div className="print:hidden sticky top-3 z-50">
        <Navbar user={user} />
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 flex flex-col gap-6 print:py-0 print:px-0">

        {/* Universal Tab Selector Bar (Desktop & Mobile) */}
        <div className="flex justify-center bg-white/70 p-1.5 rounded-2xl shadow-xs ring-1 ring-gray-100/50 border border-rose-100/60 print:hidden">
          <div className="flex items-center gap-1.5 w-full max-w-2xl">
            {[
              { id: "sessions", label: "Sessions", icon: <Layers className="w-3.5 h-3.5" /> },
              { id: "workspace", label: "Live Workspace", icon: <Zap className="w-3.5 h-3.5" /> },
              { id: "archive", label: "Questions Archive", icon: <Archive className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as "sessions" | "workspace" | "archive")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-rose-600 text-white shadow-md shadow-rose-200"
                    : "text-gray-500 hover:bg-rose-50/50 hover:text-rose-600"
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Tabbed Workspace Content */}
        <div className="print:hidden">
          {activeTab === "sessions" && (
            <div className="animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                <QuizArenaSidebar
                  sessions={sessions}
                  selectedSessionId={selectedSessionId}
                  onSelectSession={(id) => {
                    pickSession(id);
                    setActiveTab("workspace"); // Auto switch to workspace
                  }}
                  onDeleteSession={handleDeleteSession}
                  onExportSession={handleExportSession}
                  role={role}
                />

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
              {/* IST Clock Badge — top-right corner of workspace */}
              <div className="flex justify-end">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-600 text-white rounded-xl shadow-md font-bold text-xs tracking-wide">
                  <Clock className="w-3.5 h-3.5 animate-pulse text-rose-200" />
                  <span>🇮🇳 {currentIST} IST</span>
                </div>
              </div>
              {!sessionsLoaded || (loading && !selectedSession) ? (
                <div className="relative overflow-hidden rounded-3xl bg-white border border-rose-100 shadow-xl shadow-rose-50/50 p-8 text-center animate-pulse">
                  <div className="h-6 w-1/3 bg-rose-100/70 rounded-md mx-auto mb-4" />
                  <div className="h-4 w-1/2 bg-rose-50/50 rounded-md mx-auto mb-6" />
                  <div className="w-full aspect-video rounded-2xl bg-rose-50/40" />
                </div>
              ) : !selectedSession || !selectedSession.isActive ? (
                <div className="bg-white border border-rose-100 rounded-3xl p-8 text-center shadow-xl shadow-rose-50/50">
                  <HelpCircle className="w-12 h-12 text-rose-350 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-gray-900 mb-2">No Session is Active Now</h3>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto font-medium">
                    Please check back later or select an active session from the "Sessions" tab.
                  </p>
                </div>
              ) : loading ? (
                <div className="relative overflow-hidden rounded-3xl bg-white border border-rose-100 shadow-xl shadow-rose-50/50 p-8 text-center animate-pulse">
                  <div className="h-6 w-1/3 bg-rose-100/70 rounded-md mx-auto mb-4" />
                  <div className="h-4 w-1/2 bg-rose-50/50 rounded-md mx-auto mb-6" />
                  <div className="w-full aspect-video rounded-2xl bg-rose-50/40" />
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
                questions={allQuestions}
                selectedQuestionId={question?._id || null}
                sessionAnswers={sessionAnswers}
                filter={filter}
                setFilter={setFilter}
                onSelectQuestion={(id) => {
                  selectQuestion(id);
                  setActiveTab("workspace"); // Auto switch to workspace to view selected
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
