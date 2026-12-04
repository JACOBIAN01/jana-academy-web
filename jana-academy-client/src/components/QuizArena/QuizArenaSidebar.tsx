import { Calendar, FileText, Layers, Trash2, CheckCircle2, Clock3 } from "lucide-react";

export type SessionItem = {
  _id: string;
  name: string;
  status: "Created" | "Started" | "Ended";
  isActive: boolean;
  startTime?: string;
  endTime?: string;
  createdAt: string;
  createdBy: {
    name: string;
  };
};

interface QuizArenaSidebarProps {
  sessions: SessionItem[];
  selectedSessionId: string | null;
  onSelectSession: (id: string) => void;
  onDeleteSession?: (id: string) => void;
  onExportSession?: (session: SessionItem) => void;
  role?: string | null;
}

const statusConfig = {
  Ended: {
    label: "Ended",
    icon: <CheckCircle2 className="w-3 h-3" />,
    className: "bg-gray-100 text-gray-500 border border-gray-200",
  },
  Started: {
    label: "Live",
    icon: <span className="flex h-2 w-2 relative"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" /></span>,
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  Created: {
    label: "Scheduled",
    icon: <Clock3 className="w-3 h-3" />,
    className: "bg-amber-50 text-amber-700 border border-amber-200",
  },
};

export default function QuizArenaSidebar({
  sessions,
  selectedSessionId,
  onSelectSession,
  onDeleteSession,
  onExportSession,
  role,
}: QuizArenaSidebarProps) {
  const isAdmin = role === "Admin" || role === "Super_Admin" || role === "Quiz_Master";

  return (
    <aside className="w-full bg-white border border-rose-100 rounded-3xl shadow-lg shadow-rose-50/50 flex flex-col gap-0 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3.5">
        <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center">
          <Layers className="w-4 h-4 text-rose-600" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-gray-900 leading-tight">Quiz Sessions</h2>
          <p className="text-xs text-gray-500 font-semibold">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Sessions Table */}
      <div>
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-500 font-semibold">
            No quiz sessions yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-gray-500">Session</th>
                <th className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-gray-500 hidden sm:table-cell">Created By</th>
                <th className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-gray-500 hidden sm:table-cell">Date</th>
                <th className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-gray-500">Status</th>
                {(isAdmin || role === "Super_Admin") && (
                  <th className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-gray-500 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessions.map((session) => {
                const isSelected = selectedSessionId === session._id;
                const status = statusConfig[session.status];

                return (
                  <tr
                    key={session._id}
                    onClick={() => onSelectSession(session._id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-rose-50/50"
                        : "hover:bg-gray-50/70"
                    }`}
                  >
                    {/* Session name */}
                    <td className={`px-3 py-3 border-l-2 ${isSelected ? "border-l-rose-500" : "border-l-transparent"}`}>
                      <span className={`text-xs font-bold block truncate max-w-[100px] ${isSelected ? "text-rose-700" : "text-gray-800"}`}>
                        {session.name}
                      </span>
                    </td>

                    {/* Creator */}
                    <td className="px-3 py-3 hidden sm:table-cell">
                      <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">
                        {session.createdBy?.name || "—"}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-3 py-3 hidden sm:table-cell">
                      <span className="text-xs text-gray-500 font-semibold whitespace-nowrap flex items-center gap-1">
                        <Calendar className="w-3 h-3 shrink-0" />
                        {new Date(session.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold uppercase tracking-wide whitespace-nowrap ${status.className}`}>
                        {status.icon}
                        {status.label}
                      </span>
                    </td>

                    {/* Actions */}
                    {(isAdmin || role === "Super_Admin") && (
                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-0.5">
                          {isAdmin && onExportSession && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onExportSession(session); }}
                              className="grid h-10 w-10 place-items-center rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Export PDF Report"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                          )}
                          {role === "Super_Admin" && onDeleteSession && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onDeleteSession(session._id); }}
                              className="grid h-10 w-10 place-items-center rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Delete Session"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </aside>
  );
}
