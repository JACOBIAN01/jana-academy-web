import { useEffect, useState } from "react";
import { Search, Shield, Ban, ChevronLeft, ChevronRight } from "lucide-react";
import { useUI } from "../../context/UIContext";
import { api, errorMessage } from "../../utils/api";
import UserPhoto from "../UI/UserPhoto";
import AlponaLoader from "../UI/AlponaLoader";

type UserItem = {
  _id: string;
  name: string;
  email: string;
  role: "Super_Admin" | "Admin" | "Quiz_Master" | "User";
  status: "Active" | "Banned";
  photoURL?: string;
  points?: number;
};

type UsersPage = {
  users: UserItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type UsersTabProps = {
  appUserId: string | undefined;
  currentUserRole: string | null;
  /** A role or status changed, so the dashboard totals may have too. */
  onUsersChanged: () => void;
};

const SEARCH_DELAY_MS = 300;

const ROLE_LABELS: Record<UserItem["role"], string> = {
  Super_Admin: "Super Admin",
  Admin: "Admin",
  Quiz_Master: "Quiz Master",
  User: "User",
};
const ROLES = Object.keys(ROLE_LABELS) as UserItem["role"][];

export default function UsersTab({ appUserId, currentUserRole, onUsersChanged }: UsersTabProps) {
  const { addToast } = useUI();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<UsersPage | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);

  // Search on the server once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams({
      page: String(page),
      role: roleFilter,
      status: statusFilter,
    });
    if (search) params.set("search", search);

    api<UsersPage>(`/admin/users?${params}`)
      .then((data) => {
        if (ignore) return;
        setResult(data);
        setLoadState("ready");
        // The server moves to the last page when this one no longer exists.
        if (data.page !== page) setPage(data.page);
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to load users:", err);
        setLoadState("error");
      });
    return () => {
      ignore = true;
    };
  }, [page, search, roleFilter, statusFilter, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const retry = () => {
    setLoadState("loading");
    reload();
  };

  const updateUser = async (
    userId: string,
    field: "role" | "status",
    value: string,
    successMessage: string
  ) => {
    try {
      await api(`/admin/users/${userId}/${field}`, { method: "PATCH", body: { [field]: value } });
      addToast(successMessage, "success");
      reload();
      onUsersChanged();
    } catch (err) {
      addToast(errorMessage(err, `Failed to update user ${field}`), "error");
    }
  };

  const onRoleChange = (userId: string, role: string) =>
    updateUser(userId, "role", role, "User role updated successfully");
  const onStatusChange = (userId: string, status: string) =>
    updateUser(userId, "status", status, `User is now marked as ${status}`);

  // Only a Super Admin can grant Admin or Super Admin (the server checks too).
  const canGrant = (role: UserItem["role"]) =>
    currentUserRole === "Super_Admin" || role === "Quiz_Master" || role === "User";

  const users = result?.users ?? [];
  const firstShown = result && result.total > 0 ? (result.page - 1) * result.pageSize + 1 : 0;
  const lastShown = result ? firstShown + users.length - (users.length > 0 ? 1 : 0) : 0;

  return (
    <div className="bg-white border border-stone-200 rounded-md p-6 md:p-8 space-y-6 animate-fade-in text-left">
      {/* Filters panel */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-3 w-4.5 h-4.5 text-stone-500" />
          <input
            type="text"
            aria-label="Search users by name or email"
            placeholder="Search user name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full rounded-sm border border-field pl-10 pr-4 py-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden"
          />
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="w-1/2 md:w-auto rounded-sm border border-field px-3 py-2 text-base sm:text-sm focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500 bg-white"
          >
            <option value="all">All Roles</option>
            <option value="Super_Admin">Super Admins</option>
            <option value="Admin">Admins</option>
            <option value="Quiz_Master">Quiz Masters</option>
            <option value="User">Users</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-1/2 md:w-auto rounded-sm border border-field px-3 py-2 text-base sm:text-sm focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500 bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Banned">Banned Only</option>
          </select>
        </div>
      </div>

      {/* Users Directory Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-200 text-sm font-semibold text-stone-500 pb-3">
              <th className="pb-3 pr-4">User</th>
              <th className="pb-3 pr-4">Role</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4 text-center">Streak Points</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 text-sm">
            {users.map((u) => {
              const isSelf = u._id === appUserId;
              
              // Hierarchy rule: Admins cannot promote/demote or ban other Admins/Super_Admins
              const isTargetHigher =
                currentUserRole === "Admin" &&
                (u.role === "Admin" || u.role === "Super_Admin");

              return (
                <tr key={u._id} className="hover:bg-laal-50/10">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-3">
                      <UserPhoto
                        src={u.photoURL}
                        className="w-10 h-10 rounded-full object-cover border border-stone-200"
                      />
                      <div>
                        <p className="font-bold text-stone-900">
                          {u.name} {isSelf && "(You)"}
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-sm text-xs font-bold ${
                        u.role === "Super_Admin"
                          ? "bg-zari-50 text-zari-800 border border-zari-300"
                          : u.role === "Admin"
                          ? "bg-laal-50 text-laal-700 border border-laal-200"
                          : u.role === "Quiz_Master"
                          ? "bg-stone-100 text-stone-800 border border-stone-300"
                          : "bg-white text-stone-700 border border-stone-300"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-4 pr-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-sm text-xs font-bold ${
                        u.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-stone-900 text-white border border-stone-900"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-4 pr-4 text-center font-bold text-laal-600">
                    {u.points || 0}
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Role Dropdown Selector */}
                      <div className="flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-stone-500" />
                        <select
                          aria-label={`Role for ${u.name}`}
                          disabled={isSelf || isTargetHigher}
                          value={u.role}
                          onChange={(e) => onRoleChange(u._id, e.target.value)}
                          className="rounded-sm border border-field px-2 py-1 text-base sm:text-xs font-bold text-stone-700 focus:outline-hidden focus:border-laal-500 focus:ring-1 focus:ring-laal-500 bg-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {/* The user's current role is always listed, so the select shows it. */}
                          {ROLES.filter((r) => canGrant(r) || r === u.role).map((r) => (
                            <option key={r} value={r} disabled={!canGrant(r)}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Ban Toggle Button */}
                      <button
                        disabled={isSelf || isTargetHigher}
                        onClick={() =>
                          onStatusChange(
                            u._id,
                            u.status === "Banned" ? "Active" : "Banned"
                          )
                        }
                        className={`inline-flex min-h-10 items-center px-3 rounded-sm border text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                          u.status === "Banned"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/50"
                            : "bg-laal-50 border-laal-200 text-laal-700 hover:bg-laal-50"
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

            {loadState === "loading" && (
              <tr>
                <td colSpan={5}>
                  <AlponaLoader label="Loading users…" />
                </td>
              </tr>
            )}

            {loadState === "error" && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-stone-500">
                  We couldn't load the user directory.{" "}
                  <button
                    type="button"
                    onClick={retry}
                    className="font-semibold text-laal-600 hover:underline cursor-pointer"
                  >
                    Try again
                  </button>
                </td>
              </tr>
            )}

            {loadState === "ready" && users.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-stone-500">
                  No users match the search queries.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {result && result.total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-stone-500">
          <p>
            Showing {firstShown}–{lastShown} of {result.total} users
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={result.page <= 1}
              className="flex items-center gap-1 rounded-sm border border-stone-200 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="px-2 font-medium">
              Page {result.page} of {result.totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(result.totalPages, current + 1))}
              disabled={result.page >= result.totalPages}
              className="flex items-center gap-1 rounded-sm border border-stone-200 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
