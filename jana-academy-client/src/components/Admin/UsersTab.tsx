import { Search, Shield, Ban } from "lucide-react";
import Logo from "../../assets/logo.png";

type UserItem = {
  _id: string;
  name: string;
  email: string;
  role: "Super_Admin" | "Admin" | "Quiz_Master" | "User";
  status: "Active" | "Banned";
  photoURL?: string;
  points?: number;
};

type UsersTabProps = {
  users: UserItem[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  roleFilter: string;
  setRoleFilter: (role: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  appUserId: string | undefined;
  currentUserRole: string | null;
  onRoleChange: (userId: string, newRole: string) => void;
  onStatusChange: (userId: string, newStatus: string) => void;
};

export default function UsersTab({
  users,
  searchQuery,
  setSearchQuery,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  appUserId,
  currentUserRole,
  onRoleChange,
  onStatusChange,
}: UsersTabProps) {
  
  // Filter users based on query and dropdown states
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesStatus = statusFilter === "all" || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 animate-fade-in text-left">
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
            className="w-1/2 md:w-auto rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none bg-white"
          >
            <option value="all">All Roles</option>
            <option value="Super_Admin">Super Admins</option>
            <option value="Admin">Admins</option>
            <option value="Quiz_Master">Quiz Masters</option>
            <option value="User">Users</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-1/2 md:w-auto rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none bg-white"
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
              const isSelf = u._id === appUserId;
              
              // Hierarchy rule: Admins cannot promote/demote or ban other Admins/Super_Admins
              const isTargetHigher =
                currentUserRole === "Admin" &&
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
                          : u.role === "Quiz_Master"
                          ? "bg-pink-100 text-pink-700 border border-pink-200"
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
                      {/* Role Dropdown Selector */}
                      <div className="flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-gray-400" />
                        <select
                          disabled={isSelf || isTargetHigher}
                          value={u.role}
                          onChange={(e) => onRoleChange(u._id, e.target.value)}
                          className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 bg-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {currentUserRole === "Super_Admin" && (
                            <>
                              <option value="Super_Admin">Super Admin</option>
                              <option value="Admin">Admin</option>
                            </>
                          )}
                          {currentUserRole === "Admin" && u.role === "Admin" && (
                            <option value="Admin">Admin</option>
                          )}
                          <option value="Quiz_Master">Quiz Master</option>
                          <option value="User">User</option>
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
                  No users match the search queries.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
