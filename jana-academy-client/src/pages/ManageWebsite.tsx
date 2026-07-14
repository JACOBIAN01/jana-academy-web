import { useEffect, useState } from "react";
import { useAuth } from "../Auth/AuthProvider";
import Navbar from "../components/Navbar/Navbar";
import { auth } from "../Auth/auth";
import { useUI } from "../context/UIContext";
import {
  Users,
  HelpCircle,
  MessageSquare,
  BarChart3,
  Trophy,
  Activity,
} from "lucide-react";

// Import modular tab sub-components
import OverviewTab from "../components/Admin/OverviewTab";
import UsersTab from "../components/Admin/UsersTab";
import QuizTab from "../components/Admin/QuizTab";
import ResultsTab from "../components/Admin/ResultsTab";
import FeedbackTab from "../components/Admin/FeedbackTab";
import AnalyticsTab from "../components/Admin/AnalyticsTab";

// --- Type Definitions ---
type DashboardStats = {
  totalUsers: number;
  totalAdmins: number;
  totalBanned: number;
  totalFeedback: number;
};

type UserItem = {
  _id: string;
  name: string;
  email: string;
  role: "Super_Admin" | "Admin" | "Quiz_Master" | "User";
  status: "Active" | "Banned";
  photoURL?: string;
  points?: number;
};

type AnswerItem = {
  _id: string;
  answerText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    photoURL?: string;
    points: number;
  };
};

type FeedbackItem = {
  _id: string;
  feedbackText: string;
  createdAt: string;
  userId: {
    name: string;
    email: string;
    photoURL?: string;
  };
};

type YearlyResultItem = {
  _id: string;
  year: number;
  first: string;
  second: string;
  third: string;
};

type JaqplResultItem = {
  _id: string;
  year: number;
  champion: string;
  runner_up: string;
};

type TabType = "overview" | "users" | "quiz" | "results" | "feedback" | "analytics";

export default function ManageWebsite() {
  const { user, role, appUser } = useAuth();
  const { addToast, confirm } = useUI();
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);

  // Quiz Results States
  const [yearlyResults, setYearlyResults] = useState<YearlyResultItem[]>([]);
  const [jaqplResults, setJaqplResults] = useState<JaqplResultItem[]>([]);

  // User directory search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // New question form state
  const [newQuestionText, setNewQuestionText] = useState("");
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL;
  const isAuthorized = role === "Admin" || role === "Super_Admin";

  // --- API Fetch Functions ---

  const fetchStats = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setStats(await res.json());
    } catch (err) {
      console.error("Failed to load dashboard stats:", err);
    }
  };

  const fetchUsers = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setUsers(await res.json());
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  };

  const fetchAnswers = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/questions/answers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setAnswers(await res.json());
    } catch (err) {
      console.error("Failed to load quiz answers:", err);
    }
  };

  const fetchFeedbacks = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/feedback`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setFeedbacks(await res.json());
    } catch (err) {
      console.error("Failed to load feedback log:", err);
    }
  };

  const fetchYearlyResults = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/results/yearly`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setYearlyResults(await res.json());
    } catch (err) {
      console.error("Failed to load yearly results:", err);
    }
  };

  const fetchJaqplResults = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/results/jaqpl`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setJaqplResults(await res.json());
    } catch (err) {
      console.error("Failed to load JAQPL results:", err);
    }
  };

  const loadTabData = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      fetchStats(token);
      if (activeTab === "users") fetchUsers(token);
      if (activeTab === "quiz") fetchAnswers(token);
      if (activeTab === "feedback") fetchFeedbacks(token);
      if (activeTab === "results") {
        fetchYearlyResults(token);
        fetchJaqplResults(token);
      }
    } catch (err) {
      console.error("Failed to load current tab data:", err);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadTabData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, API_URL, isAuthorized]);

  // --- Administrative User Mutation Handlers ---

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update role");
      }

      addToast("User role updated successfully", "success");
      fetchUsers(token);
      fetchStats(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to update user role", "error");
    }
  };

  const handleStatusChange = async (userId: string, newStatus: string) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(
        `${API_URL}/api/v1/admin/users/${userId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update user status");
      }

      addToast(`User is now marked as ${newStatus}`, "success");
      fetchUsers(token);
      fetchStats(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to change user status", "error");
    }
  };

  // --- Quiz Riddle Management Handlers ---

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    setIsSubmittingQuestion(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ questionText: newQuestionText }),
      });

      if (!res.ok) throw new Error("Failed to publish question");

      addToast("New riddle published successfully!", "success");
      setNewQuestionText("");
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to publish question", "error");
    } finally {
      setIsSubmittingQuestion(false);
    }
  };

  const sendGradeRequest = async (
    answerId: string,
    isCorrect: boolean,
    points: number
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();
      const res = await fetch(
        `${API_URL}/api/v1/admin/answers/${answerId}/grade`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isCorrect, points }),
        }
      );

      if (!res.ok) throw new Error("Failed to submit grading decision");

      addToast(`Answer marked as ${isCorrect ? "Correct" : "Incorrect"}`, "success");
      fetchAnswers(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Failed to grade answer", "error");
      throw error;
    }
  };

  // --- Dynamic Results Mutation Handlers ---

  const handleSaveYearlyResult = async (
    form: { year: string; first: string; second: string; third: string },
    id?: string
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const method = id ? "PATCH" : "POST";
      const url = id
        ? `${API_URL}/api/v1/results/yearly/${id}`
        : `${API_URL}/api/v1/results/yearly`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to save yearly result");
      }

      addToast("Yearly result saved successfully", "success");
      fetchYearlyResults(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Error saving yearly result", "error");
      throw error;
    }
  };

  const handleDeleteYearlyResult = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete Yearly Result?",
      message: "Are you sure you want to delete this yearly result?",
      variant: "danger",
    });
    if (!isConfirmed) return;

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/results/yearly/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to delete yearly result");

      addToast("Yearly result deleted successfully", "success");
      fetchYearlyResults(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Error deleting yearly result", "error");
    }
  };

  const handleSaveJaqplResult = async (
    form: { year: string; champion: string; runner_up: string },
    id?: string
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const method = id ? "PATCH" : "POST";
      const url = id
        ? `${API_URL}/api/v1/results/jaqpl/${id}`
        : `${API_URL}/api/v1/results/jaqpl`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to save JAQPL result");
      }

      addToast("JAQPL result saved successfully", "success");
      fetchJaqplResults(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Error saving JAQPL result", "error");
      throw error;
    }
  };

  const handleDeleteJaqplResult = async (id: string) => {
    const isConfirmed = await confirm({
      title: "Delete JAQPL Result?",
      message: "Are you sure you want to delete this JAQPL result?",
      variant: "danger",
    });
    if (!isConfirmed) return;

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(`${API_URL}/api/v1/results/jaqpl/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to delete JAQPL result");

      addToast("JAQPL result deleted successfully", "success");
      fetchJaqplResults(token);
    } catch (err) {
      const error = err as Error;
      addToast(error.message || "Error deleting JAQPL result", "error");
    }
  };

  // --- Rendering Block ---

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center border border-rose-100 shadow-xl space-y-6">
          <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Access Restricted</h1>
            <p className="text-sm text-gray-500 mt-2">
              This panel is only accessible to authenticated Administrators or Super Admins.
            </p>
          </div>
          <a
            href="/"
            className="inline-block bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-2.5 rounded-full transition shadow-md"
          >
            Go Back Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 pb-16">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 mt-8">
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-col md:items-center md:justify-between gap-4 mb-8">
          <div className="text-left">
            <h1 className="text-3xl font-extrabold text-gray-950 text-center">
              Academy Management Dashboard
            </h1>
          </div>
         
          {/* Navigation Tab buttons */}
          <div className="flex items-center gap-1.5 bg-white border border-rose-100/60 p-1.5 rounded-2xl shadow-xs overflow-x-auto whitespace-nowrap">
            {[
              { id: "overview", label: "Overview", icon: Activity },
              { id: "users", label: "Users", icon: Users },
              { id: "quiz", label: "Quiz & Answers", icon: HelpCircle },
              { id: "results", label: "Quiz Results", icon: Trophy },
              { id: "feedback", label: "Feedback Log", icon: MessageSquare },
              ...(role === "Super_Admin"
                ? [{ id: "analytics", label: "Analytics", icon: BarChart3 }]
                : []),
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl transition cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-rose-50 text-rose-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-rose-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* --- Render Tab Contents Modularly --- */}
        {activeTab === "overview" && <OverviewTab stats={stats} />}

        {activeTab === "users" && (
          <UsersTab
            users={users}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            roleFilter={roleFilter}
            setRoleFilter={setRoleFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            appUserId={appUser?._id}
            currentUserRole={role}
            onRoleChange={handleRoleChange}
            onStatusChange={handleStatusChange}
          />
        )}

        {activeTab === "quiz" && (
          <QuizTab
            newQuestionText={newQuestionText}
            setNewQuestionText={setNewQuestionText}
            isSubmittingQuestion={isSubmittingQuestion}
            onPublishQuestion={handleCreateQuestion}
            answers={answers}
            onGradeAnswer={sendGradeRequest}
          />
        )}

        {activeTab === "results" && (
          <ResultsTab
            yearlyResults={yearlyResults}
            jaqplResults={jaqplResults}
            onSaveYearlyResult={handleSaveYearlyResult}
            onDeleteYearlyResult={handleDeleteYearlyResult}
            onSaveJaqplResult={handleSaveJaqplResult}
            onDeleteJaqplResult={handleDeleteJaqplResult}
          />
        )}

        {activeTab === "feedback" && <FeedbackTab feedbacks={feedbacks} />}

        {activeTab === "analytics" && role === "Super_Admin" && <AnalyticsTab />}
      </main>
    </div>
  );
}
