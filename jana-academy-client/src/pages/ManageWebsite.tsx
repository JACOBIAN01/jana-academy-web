import { useEffect, useState } from "react";
import {
  Users,
  HelpCircle,
  MessageSquare,
  BarChart3,
  Ban,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  Shield,
  Trophy,
} from "lucide-react";
import Navbar from "../components/Navbar/Navbar";
import { useAuth } from "../Auth/AuthProvider";
import { auth } from "../Auth/auth";
import Logo from "../assets/logo.png";

type DashboardStats = {
  totalUsers: number;
  totalAdmins: number;
  totalBanned: number;
  totalGallery: number;
  totalFeedback: number;
};

type UserItem = {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: "Super_Admin" | "Admin" | "User";
  status: "Active" | "Banned";
  points: number;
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

type TabType = "overview" | "users" | "quiz" | "feedback";

export default function ManageWebsite() {
  const { user, role, appUser } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);

  // States for user searches and filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // New question form state
  const [newQuestionText, setNewQuestionText] = useState("");
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);

  // Grading modal or popup state
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [awardedPoints, setAwardedPoints] = useState(10);

  const API_URL = import.meta.env.VITE_API_URL;

  const isAuthorized = role === "Admin" || role === "Super_Admin";

  const fetchStats = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setStats(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setUsers(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnswers = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/questions/answers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setAnswers(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFeedbacks = async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/feedback`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setFeedbacks(await res.json());
    } catch (err) {
      console.error(err);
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
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadTabData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, API_URL, isAuthorized]);

  const handleRoleChange = async (targetUserId: string, newRole: string) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(
        `${API_URL}/api/v1/admin/users/${targetUserId}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to change user role");
      }

      alert("User role updated successfully");
      fetchUsers(token);
      fetchStats(token);
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Failed to update user role");
    }
  };

  const handleStatusChange = async (targetUserId: string, newStatus: string) => {
    const actionText = newStatus === "Banned" ? "ban" : "unban";
    if (!confirm(`Are you sure you want to ${actionText} this user?`)) return;

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      const token = await currentUser.getIdToken();

      const res = await fetch(
        `${API_URL}/api/v1/admin/users/${targetUserId}/status`,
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
        const data = await res.json();
        throw new Error(data.message || "Failed to modify user status");
      }

      alert(`User has been ${newStatus === "Banned" ? "banned" : "unbanned"}`);
      fetchUsers(token);
      fetchStats(token);
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Failed to update user status");
    }
  };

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
        body: JSON.stringify({ questionText: newQuestionText.trim() }),
      });

      if (!res.ok) throw new Error("Failed to publish question");

      alert("New daily question has been published!");
      setNewQuestionText("");
      fetchAnswers(token);
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Failed to create question");
    } finally {
      setIsSubmittingQuestion(false);
    }
  };

  const handleGrade = async (answerId: string, isCorrect: boolean) => {
    if (isCorrect) {
      setGradingId(answerId);
      setAwardedPoints(10); // reset default
    } else {
      await sendGradeRequest(answerId, false, 0);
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

      alert(`Answer marked as ${isCorrect ? "Correct" : "Incorrect"}`);
      setGradingId(null);
      fetchAnswers(token);
    } catch (err) {
      const error = err as Error;
      alert(error.message || "Failed to grade answer");
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 border border-rose-100 shadow-xl max-w-md text-center space-y-4">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-950">Access Denied</h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            You do not have administrative credentials to view this dashboard page.
            Please contact the Super Admin if you believe this is an error.
          </p>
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

  // Filter users directory
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesStatus = statusFilter === "all" || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-linear-to-b from-rose-50 via-white to-pink-50 pb-16">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 mt-8">
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-950">
              Academy Management Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-1 font-medium">
              Administrative Console: metrics, users, daily quiz grading, and feedback logs
            </p>
          </div>

          {/* Tab buttons */}
          <div className="flex items-center gap-1.5 bg-white border border-rose-100/60 p-1.5 rounded-2xl shadow-xs overflow-x-auto whitespace-nowrap">
            {(
              [
                { id: "overview", label: "Overview", icon: BarChart3 },
                { id: "users", label: "Users", icon: Users },
                { id: "quiz", label: "Quiz & Answers", icon: HelpCircle },
                { id: "feedback", label: "Feedback Log", icon: MessageSquare },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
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

        {/* TAB CONTENTS */}

        {/* 1. OVERVIEW */}
        {activeTab === "overview" && stats && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
                <div className="bg-rose-50 p-4 rounded-2xl text-rose-600">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                    Total Users
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {stats.totalUsers}
                  </h3>
                </div>
              </div>

              <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
                <div className="bg-emerald-50 p-4 rounded-2xl text-emerald-600">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                    Admins
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {stats.totalAdmins}
                  </h3>
                </div>
              </div>

              <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
                <div className="bg-amber-50 p-4 rounded-2xl text-amber-600">
                  <Ban className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                    Banned Users
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {stats.totalBanned}
                  </h3>
                </div>
              </div>

              <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
                <div className="bg-purple-50 p-4 rounded-2xl text-purple-600">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                    Feedback Reports
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {stats.totalFeedback}
                  </h3>
                </div>
              </div>
            </div>

            <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs">
              <h3 className="text-xl font-bold text-gray-950 mb-3">
                Academy Admin Instructions
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
                Welcome to the console dashboard. Here you can moderate site
                activities. Use the tabs above to manage registered users, publish the daily quiz question, check user answers to award streak points, or review submitted feedback logs. Ensure roles are managed securely as Super Admins retain complete control over all actions.
              </p>
            </div>
          </div>
        )}

        {/* 2. USERS */}
        {activeTab === "users" && (
          <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 animate-fade-in">
            {/* Filters panel */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-3 w-4.5 h-4.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search user name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-rose-500 focus:outline-none placeholder-gray-400"
                />
              </div>

              <div className="flex gap-3 w-full md:w-auto">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-1/2 md:w-auto rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="all">All Roles</option>
                  <option value="Super_Admin">Super Admins</option>
                  <option value="Admin">Admins</option>
                  <option value="User">Users</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-1/2 md:w-auto rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Active">Active Only</option>
                  <option value="Banned">Banned Only</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-400 pb-3">
                    <th className="pb-3 pr-4">User</th>
                    <th className="pb-3 pr-4">Role</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4 text-center">Streak Points</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {filteredUsers.map((u) => {
                    const isSelf = u._id === appUser?._id;
                    const isTargetHigher =
                      role === "Admin" &&
                      (u.role === "Admin" || u.role === "Super_Admin");

                    return (
                      <tr key={u._id} className="hover:bg-rose-50/10">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={u.photoURL || Logo}
                              alt={u.name}
                              className="w-10 h-10 rounded-full object-cover border border-rose-100"
                            />
                            <div>
                              <p className="font-bold text-gray-900">
                                {u.name} {isSelf && "(You)"}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              u.role === "Super_Admin"
                                ? "bg-purple-100 text-purple-700"
                                : u.role === "Admin"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              u.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : "bg-rose-50 text-rose-700 border border-rose-100"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-center font-bold text-rose-600">
                          {u.points || 0}
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Role Toggle Button */}
                            <button
                              disabled={isSelf || isTargetHigher}
                              onClick={() =>
                                handleRoleChange(
                                  u._id,
                                  u.role === "Admin" ? "User" : "Admin"
                                )
                              }
                              className={`p-1.5 rounded-lg border text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                u.role === "Admin"
                                  ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/50"
                                  : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/50"
                              }`}
                              title={
                                u.role === "Admin" ? "Demote to User" : "Make Admin"
                              }
                            >
                              <Shield className="w-3.5 h-3.5 inline mr-1" />
                              {u.role === "Admin" ? "Demote" : "Make Admin"}
                            </button>

                            {/* Ban Toggle Button */}
                            <button
                              disabled={isSelf || isTargetHigher}
                              onClick={() =>
                                handleStatusChange(
                                  u._id,
                                  u.status === "Banned" ? "Active" : "Banned"
                                )
                              }
                              className={`p-1.5 rounded-lg border text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                u.status === "Banned"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/50"
                                  : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/50"
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5 inline mr-1" />
                              {u.status === "Banned" ? "Unban" : "Ban"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        No users match the search and filter query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. QUIZ & ANSWERS */}
        {activeTab === "quiz" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            {/* Publisher side */}
            <div className="lg:col-span-1 bg-white border border-rose-100 rounded-3xl p-6 shadow-xs space-y-4 h-fit">
              <h3 className="text-lg font-bold text-gray-900">
                Publish Daily Quiz
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed font-medium">
                Type the mathematics riddle, general knowledge query, or creative
                riddle. Publishing will deactivate previous questions automatically.
              </p>

              <form onSubmit={handleCreateQuestion} className="space-y-4">
                <textarea
                  required
                  rows={4}
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="Type riddle text description..."
                  className="w-full rounded-2xl border border-gray-200 p-3.5 focus:border-rose-500 focus:outline-none text-sm text-gray-800 placeholder-gray-400"
                />
                <button
                  type="submit"
                  disabled={isSubmittingQuestion}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md cursor-pointer disabled:bg-rose-300"
                >
                  {isSubmittingQuestion ? "Publishing..." : "Publish Riddle"}
                </button>
              </form>
            </div>

            {/* Answers grading list */}
            <div className="lg:col-span-2 bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
              <h3 className="text-lg font-bold text-gray-900 border-b border-gray-50 pb-3">
                Riddle Answers for Grading
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-400 pb-3">
                      <th className="pb-3 pr-4">User</th>
                      <th className="pb-3 pr-4">Answer Text</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-sm">
                    {answers.map((ans) => {
                      return (
                        <tr key={ans._id} className="hover:bg-rose-50/10">
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={ans.userId?.photoURL || Logo}
                                alt={ans.userId?.name}
                                className="w-8 h-8 rounded-full object-cover border border-rose-100"
                              />
                              <div>
                                <p className="font-bold text-gray-900">
                                  {ans.userId?.name || "Deleted User"}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  Points: {ans.userId?.points || 0}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 pr-4">
                            <p className="font-medium text-gray-800 max-w-sm wrap-break-word">
                              {ans.answerText}
                            </p>
                          </td>
                          <td className="py-4 pr-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                                ans.isCorrect === null
                                  ? "bg-amber-100 text-amber-700"
                                  : ans.isCorrect === true
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {ans.isCorrect === null
                                ? "Pending"
                                : ans.isCorrect === true
                                ? `Correct (+${ans.pointsAwarded})`
                                : "Incorrect"}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleGrade(ans._id, true)}
                                className="p-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                                title="Mark Correct"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleGrade(ans._id, false)}
                                className="p-1 rounded bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                                title="Mark Incorrect"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {answers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-gray-500">
                          No user answers submitted yet for today's active question.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. FEEDBACK */}
        {activeTab === "feedback" && (
          <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 animate-fade-in">
            <h3 className="text-lg font-bold text-gray-900 border-b border-gray-50 pb-3">
              User Feedbacks and Reviews
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedbacks.map((f) => {
                return (
                  <div
                    key={f._id}
                    className="border border-gray-150 rounded-2xl p-5 bg-gray-50 flex flex-col justify-between"
                  >
                    <p className="text-gray-800 text-sm font-semibold leading-relaxed">
                      "{f.feedbackText}"
                    </p>

                    <div className="flex items-center gap-2 border-t border-gray-200/50 pt-3 mt-4">
                      <img
                        src={f.userId?.photoURL || Logo}
                        alt={f.userId?.name}
                        className="w-7 h-7 rounded-full object-cover border border-rose-100"
                      />
                      <div>
                        <p className="text-xs font-bold text-gray-900">
                          {f.userId?.name || "Deleted User"}
                        </p>
                        <p className="text-[9px] text-gray-400 uppercase font-semibold tracking-wider">
                          {new Date(f.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {feedbacks.length === 0 && (
                <div className="col-span-2 py-8 text-center text-gray-500">
                  No user feedback reports available yet.
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Points Award Modal */}
      {gradingId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-xs shadow-2xl p-6 border border-rose-100 text-center space-y-4">
            <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
            <div>
              <h3 className="text-lg font-bold text-gray-900">Award Streak Points</h3>
              <p className="text-xs text-gray-500 mt-1">
                Set the score for this correct riddle resolution.
              </p>
            </div>

            <input
              type="number"
              value={awardedPoints}
              onChange={(e) => setAwardedPoints(Number(e.target.value))}
              placeholder="E.g. 10"
              className="w-full text-center rounded-xl border border-gray-200 py-2.5 font-bold focus:border-rose-500 focus:outline-none"
            />

            <div className="flex gap-2">
              <button
                onClick={() => setGradingId(null)}
                className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-xl transition font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => sendGradeRequest(gradingId, true, awardedPoints)}
                className="w-1/2 bg-rose-600 hover:bg-rose-700 text-white py-2 rounded-xl transition font-semibold shadow-md shadow-rose-100 cursor-pointer"
              >
                Award Points
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
