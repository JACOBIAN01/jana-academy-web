import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../Auth/AuthProvider";
import Navbar from "../components/Navbar/Navbar";
import AskSignIn from "../components/Auth/AskSignIn";
import ProfileLoader from "../components/Profile/ProfileLoader";
import { useUI } from "../context/UIContext";
import { api, errorMessage } from "../utils/api";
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
  const { user, role, appUser, loading } = useAuth();
  const { addToast, confirm } = useUI();
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [answers, setAnswers] = useState<AnswerItem[]>([]);

  // Quiz Results States
  const [yearlyResults, setYearlyResults] = useState<YearlyResultItem[]>([]);
  const [jaqplResults, setJaqplResults] = useState<JaqplResultItem[]>([]);

  const isAuthorized = role === "Admin" || role === "Super_Admin";

  // --- API Fetch Functions ---

  const loadStats = useCallback(() => {
    api<DashboardStats>("/admin/stats")
      .then(setStats)
      .catch((err) => console.error("Failed to load dashboard stats:", err));
  }, []);

  const loadAnswers = useCallback(() => {
    api<AnswerItem[]>("/admin/questions/answers")
      .then(setAnswers)
      .catch((err) => console.error("Failed to load quiz answers:", err));
  }, []);

  const loadYearlyResults = useCallback(() => {
    api<YearlyResultItem[]>("/results/yearly")
      .then(setYearlyResults)
      .catch((err) => console.error("Failed to load yearly results:", err));
  }, []);

  const loadJaqplResults = useCallback(() => {
    api<JaqplResultItem[]>("/results/jaqpl")
      .then(setJaqplResults)
      .catch((err) => console.error("Failed to load JAQPL results:", err));
  }, []);

  // The users and feedback tabs load their own pages.
  useEffect(() => {
    if (!isAuthorized) return;
    loadStats();
    if (activeTab === "quiz") loadAnswers();
    if (activeTab === "results") {
      loadYearlyResults();
      loadJaqplResults();
    }
  }, [activeTab, isAuthorized, loadStats, loadAnswers, loadYearlyResults, loadJaqplResults]);

  // --- Quiz Answer Grading Handler ---

  const sendGradeRequest = async (
    answerId: string,
    isCorrect: boolean,
    points: number
  ) => {
    try {
      await api(`/admin/answers/${answerId}/grade`, {
        method: "PATCH",
        body: { isCorrect, points },
      });
      addToast(`Answer marked as ${isCorrect ? "Correct" : "Incorrect"}`, "success");
      loadAnswers();
    } catch (err) {
      addToast(errorMessage(err, "Failed to grade answer"), "error");
      throw err;
    }
  };

  // --- Dynamic Results Mutation Handlers ---

  const handleSaveYearlyResult = async (
    form: { year: string; first: string; second: string; third: string },
    id?: string
  ) => {
    try {
      await api(id ? `/results/yearly/${id}` : "/results/yearly", {
        method: id ? "PATCH" : "POST",
        body: form,
      });
      addToast("Yearly result saved successfully", "success");
      loadYearlyResults();
    } catch (err) {
      addToast(errorMessage(err, "Error saving yearly result"), "error");
      throw err;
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
      await api(`/results/yearly/${id}`, { method: "DELETE" });
      addToast("Yearly result deleted successfully", "success");
      loadYearlyResults();
    } catch (err) {
      addToast(errorMessage(err, "Error deleting yearly result"), "error");
    }
  };

  const handleSaveJaqplResult = async (
    form: { year: string; champion: string; runner_up: string },
    id?: string
  ) => {
    try {
      await api(id ? `/results/jaqpl/${id}` : "/results/jaqpl", {
        method: id ? "PATCH" : "POST",
        body: form,
      });
      addToast("JAQPL result saved successfully", "success");
      loadJaqplResults();
    } catch (err) {
      addToast(errorMessage(err, "Error saving JAQPL result"), "error");
      throw err;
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
      await api(`/results/jaqpl/${id}`, { method: "DELETE" });
      addToast("JAQPL result deleted successfully", "success");
      loadJaqplResults();
    } catch (err) {
      addToast(errorMessage(err, "Error deleting JAQPL result"), "error");
    }
  };

  // --- Rendering Block ---

  // The role is unknown until sign-in and the user sync finish; deciding
  // before that flashed "Access Restricted" at real admins.
  if (loading) {
    return <ProfileLoader />;
  }

  if (!user) {
    return <AskSignIn />;
  }

  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 flex items-center justify-center p-4">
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
          <Link
            to="/"
            className="inline-block bg-rose-600 hover:bg-rose-700 text-white font-semibold px-6 py-2.5 rounded-full transition shadow-md"
          >
            Go Back Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 pb-16">
      <Navbar user={user} />

      <main id="main" className="max-w-7xl mx-auto px-4 mt-8">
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
            appUserId={appUser?._id}
            currentUserRole={role}
            onUsersChanged={loadStats}
          />
        )}

        {activeTab === "quiz" && (
          <QuizTab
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

        {activeTab === "feedback" && <FeedbackTab />}

        {activeTab === "analytics" && role === "Super_Admin" && <AnalyticsTab />}
      </main>
    </div>
  );
}
