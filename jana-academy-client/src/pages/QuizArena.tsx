import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";

import Navbar from "../components/Navbar/Navbar";
import { useAuth } from "../Auth/AuthProvider";
import { getLiveIndianTime } from "../utils/timeFormatter";
import QuizArenaSidebar, { type SessionItem } from "../components/QuizArena/QuizArenaSidebar";
import SessionCreator from "../components/QuizArena/SessionCreator";
import ActiveQuestionCard, { type QuestionItem, type AnswerItem } from "../components/QuizArena/ActiveQuestionCard";
import GradingPanel, { type SubmissionItem } from "../components/QuizArena/GradingPanel";
import QuestionsArchive from "../components/QuizArena/QuestionsArchive";
import { Clock, Layers, Zap, Archive, HelpCircle } from "lucide-react";
import { useUI } from "../context/UIContext";

let globalSocket: Socket | null = null;

function getSocket(url: string) {
  if (!globalSocket) {
    globalSocket = io(url, {
      transports: ["websocket", "polling"],
      autoConnect: false,
    });
  }
  return globalSocket;
}

export default function QuizArena() {
  const { user, role } = useAuth();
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

  const selectedSessionIdRef = useRef(selectedSessionId);
  const selectedQuestionIdRef = useRef(selectedQuestionId);

  useEffect(() => {
    selectedSessionIdRef.current = selectedSessionId;
  }, [selectedSessionId]);

  useEffect(() => {
    selectedQuestionIdRef.current = selectedQuestionId;
  }, [selectedQuestionId]);


  // Clock tick in IST
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIST(getLiveIndianTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // WebSocket real-time synchronization
  useEffect(() => {
    if (!user) return;
    const socketUrl = API_URL.replace("/api/v1", "");
    const socket = getSocket(socketUrl);

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit("join-quiz-arena");

    const handleQuizEvent = (data: { type: string; sessionId?: string; questionId?: string }) => {
      console.log("WebSocket quiz-event received:", data);
      
      // Re-fetch sessions listing
      fetchSessions();

      if (data.type === "question-released") {
        setSelectedQuestionId(null);
        addToast("🔔 A new question has been released!", "info");
      } else if (data.type === "answer-submitted") {
        addToast("📩 A student has submitted their response!", "info");
      } else if (data.type === "answer-graded") {
        addToast("🎓 A quiz response has been evaluated!", "success");
      }

      // Read current state from refs to prevent closure stale state
      const currentSessionId = selectedSessionIdRef.current;
      const currentQuestionId = selectedQuestionIdRef.current;

      // If active session updates, re-fetch detail cards (using isSoftRefresh = true)
      if (currentSessionId) {
        const targetQ = data.type === "question-released" ? undefined : (currentQuestionId || undefined);
        fetchSessionDetails(currentSessionId, targetQ, true);
      } else if (data.sessionId) {
        setSelectedSessionId(data.sessionId);
      }
    };

    socket.on("quiz-event", handleQuizEvent);

    return () => {
      // Unsubscribe the event listener, but keep the connection alive!
      socket.off("quiz-event", handleQuizEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, API_URL]);

  const fetchSessions = async () => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        // By default, select the active session if one exists and we haven't selected anything
        if (data.length > 0 && !selectedSessionId) {
          const active = data.find((s: SessionItem) => s.isActive);
          if (active) {
            setSelectedSessionId(active._id);
          } else {
            setSelectedSessionId(data[0]._id);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setSessionsLoaded(true);
    }
  };

  const fetchSessionDetails = async (id: string, targetQuestionId?: string, isSoftRefresh = false) => {
    if (!isSoftRefresh) setLoading(true);
    try {
      if (!user) return;
      const token = await user.getIdToken();
      let url = `${API_URL}/api/v1/sessions/${id}`;
      if (targetQuestionId) {
        url += `?questionId=${targetQuestionId}`;
      } else if (selectedQuestionId) {
        url += `?questionId=${selectedQuestionId}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedSession(data.session);
        setAllQuestions(data.allQuestions || []);
        setQuestion(data.question);
        setUserAnswer(data.userAnswer || null);
        setSubmissions(data.submissions || []);
        setSessionAnswers(data.sessionAnswers || []);
      }
    } catch (err) {
      console.error("Failed to load session details:", err);
    } finally {
      if (!isSoftRefresh) setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSessions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (selectedSessionId) {
      setSelectedQuestionId(null);
    }
  }, [selectedSessionId]);

  useEffect(() => {
    if (selectedSessionId) {
      fetchSessionDetails(selectedSessionId, selectedQuestionId || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSessionId, selectedQuestionId]);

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
        setSelectedSessionId(data.session._id);
        await fetchSessions();
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to create session");
      }
    } catch (err) {
      const error = err as Error;
      alert(error.message);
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
        await fetchSessionDetails(id);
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
        await fetchSessionDetails(id);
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
      if (!selectedSessionId || !user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${selectedSessionId}/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ questionText: text }),
      });
      if (res.ok) {
        await fetchSessionDetails(selectedSessionId);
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
        await fetchSessionDetails(selectedSessionId!);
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
        await fetchSessionDetails(selectedSessionId!);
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
        if (selectedSessionId === id) {
          setSelectedSessionId(null);
          setSelectedSession(null);
          setQuestion(null);
          setSubmissions([]);
        }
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
                    setSelectedSessionId(id);
                    setActiveTab("workspace"); // Auto switch to workspace
                  }}
                  onDeleteSession={handleDeleteSession}
                  onExportSession={() => window.print()}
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
                      allQuestions={allQuestions}
                      sessionAnswers={sessionAnswers}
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
                  setSelectedQuestionId(id);
                  setActiveTab("workspace"); // Auto switch to workspace to view selected
                }}
              />
            </div>
          )}
        </div>

        {/* Print report fallback (only visible in print preview) */}
        {selectedSession && question && (
          <div className="hidden print:block">
            <GradingPanel
              session={selectedSession}
              question={question}
              submissions={submissions}
              allQuestions={allQuestions}
              sessionAnswers={sessionAnswers}
              filter={filter}
              onGradeAnswer={handleGradeAnswer}
            />
          </div>
        )}
      </main>


    </div>
  );
}
