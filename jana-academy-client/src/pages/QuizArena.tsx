import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import Navbar from "../components/Navbar/Navbar";
import { useAuth } from "../Auth/AuthProvider";
import { getLiveIndianTime } from "../utils/timeFormatter";
import QuizArenaSidebar, { type SessionItem } from "../components/QuizArena/QuizArenaSidebar";
import SessionCreator from "../components/QuizArena/SessionCreator";
import ActiveQuestionCard, { type QuestionItem, type AnswerItem } from "../components/QuizArena/ActiveQuestionCard";
import GradingPanel, { type SubmissionItem } from "../components/QuizArena/GradingPanel";
import { Clock } from "lucide-react";

export default function QuizArena() {
  const { user, role } = useAuth();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionItem | null>(null);
  const [question, setQuestion] = useState<QuestionItem | null>(null);
  const [userAnswer, setUserAnswer] = useState<AnswerItem | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIST, setCurrentIST] = useState(getLiveIndianTime());

  const API_URL = import.meta.env.VITE_API_URL;
  const isQuizMasterOrAdmin = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";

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
    const socket = io(socketUrl, {
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("Connected to Quiz Arena WebSocket server");
      socket.emit("join-quiz-arena");
    });

    socket.on("quiz-event", (data: { type: string; sessionId?: string; questionId?: string }) => {
      console.log("WebSocket quiz-event received:", data);
      
      // Re-fetch sessions listing
      fetchSessions();

      // If active session updates, re-fetch detail cards
      if (selectedSessionId) {
        fetchSessionDetails(selectedSessionId);
      } else if (data.sessionId) {
        setSelectedSessionId(data.sessionId);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user, selectedSessionId, API_URL]);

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
    }
  };

  const fetchSessionDetails = async (id: string) => {
    setLoading(true);
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/v1/sessions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedSession(data.session);
        setQuestion(data.question);
        setUserAnswer(data.userAnswer || null);
        setSubmissions(data.submissions || []);
      }
    } catch (err) {
      console.error("Failed to load session details:", err);
    } finally {
      setLoading(false);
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
      fetchSessionDetails(selectedSessionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSessionId]);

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
      alert(error.message);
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
      alert(error.message);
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
      alert(error.message);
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
      alert(error.message);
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
      alert(error.message);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this session and all its associated questions and answers?")) {
      return;
    }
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
      } else {
        const err = await res.json();
        throw new Error(err.message || "Failed to delete session");
      }
    } catch (err) {
      const error = err as Error;
      alert(error.message);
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
        {/* Arena Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-rose-100 pb-5 print:hidden">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-gray-900">Quiz Arena</h1>
            <p className="text-sm text-gray-500 font-semibold mt-1">
              Participate in live sessions, answer riddles, and view graded leaderboard reports.
            </p>
          </div>

          {/* Live Indian Time Display */}
          <div className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-2xl shadow-md font-bold text-sm tracking-wide shrink-0">
            <Clock className="w-4 h-4 fill-rose-150 animate-pulse text-rose-200" />
            <span>🇮🇳 IST Clock: {currentIST}</span>
          </div>
        </div>

        {/* Dashboard Grid Workspace */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 print:hidden">
          {/* Left Sidebar */}
          <div className="md:col-span-1 flex flex-col gap-6">
            <QuizArenaSidebar
              sessions={sessions}
              selectedSessionId={selectedSessionId}
              onSelectSession={setSelectedSessionId}
              onDeleteSession={handleDeleteSession}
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

          {/* Right Work Area */}
          <div className="md:col-span-3 space-y-6">
            {loading ? (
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
                    onGradeAnswer={handleGradeAnswer}
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Print report fallback (only visible in print preview) */}
        {selectedSession && question && (
          <div className="hidden print:block">
            <GradingPanel
              session={selectedSession}
              question={question}
              submissions={submissions}
              onGradeAnswer={handleGradeAnswer}
            />
          </div>
        )}
      </main>
    </div>
  );
}
