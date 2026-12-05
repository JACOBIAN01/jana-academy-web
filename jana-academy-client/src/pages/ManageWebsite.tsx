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
import { motion } from "framer-motion";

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
      <main className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="bg-white rounded-md p-8 max-w-sm w-full text-center border border-stone-200 space-y-6">
          <div className="w-16 h-16 bg-laal-50 rounded-full flex items-center justify-center text-laal-600 mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl text-stone-900">Access Restricted</h1>
            <p className="text-sm text-stone-500 mt-2">
              This panel is only accessible to authenticated Administrators or Super Admins.
            </p>
          </div>
          <Link
            to="/"
            className="inline-block bg-laal-600 hover:bg-laal-700 text-white font-semibold px-6 py-2.5 rounded-sm transition"
          >
            Go Back Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-16">
      <Navbar user={user} />

      <main id="main" className="max-w-7xl mx-auto px-4 mt-8">
        {/* Dashboard Header */}
        <div className="flex flex-col gap-6 mb-8">
          <h1 className="text-3xl sm:text-4xl text-stone-900">
            Academy Management Dashboard
          </h1>

          {/* Navigation Tab buttons */}
          <div className="flex items-stretch border-b border-stone-200 overflow-x-auto whitespace-nowrap">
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
                  type="button"
                  onClick={() => setActiveTab(tab.id as TabType)}
                  aria-current={activeTab === tab.id ? "true" : undefined}
                  className={`relative flex items-center gap-2 min-h-12 -mb-px border-b-[3px] border-transparent px-4 text-sm font-semibold transition cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-laal-500 ${
                    activeTab === tab.id ? "text-laal-700" : "text-stone-600 hover:text-laal-700"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {/* The red underline slides over to the tab that was picked. */}
                  {activeTab === tab.id && (
                    <motion.span
                      layoutId="manage-tab-underline"
                      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className="absolute inset-x-0 -bottom-[3px] h-[3px] bg-laal-600"
                    />
                  )}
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
