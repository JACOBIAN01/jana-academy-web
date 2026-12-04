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
    className: "bg-gray-100 text-gray-600 border border-gray-200",
  },
  Started: {
    label: "Live",
    icon: <span className="flex h-2 w-2 relative"><span className="animate-ping-brief absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" /></span>,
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

      {/* Sessions list. Details sit under each name: the card is too narrow
          on phones and beside the controls on desktop for separate columns. */}
      <div>
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-500 font-semibold">
            No quiz sessions yet.
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sessions.map((session) => {
              const isSelected = selectedSessionId === session._id;
              const status = statusConfig[session.status];
              const canExport = isAdmin && onExportSession;
              const canDelete = role === "Super_Admin" && onDeleteSession;

              return (
                <li
                  key={session._id}
                  className={`flex items-center border-l-2 transition-colors ${
                    isSelected ? "border-l-rose-500 bg-rose-50/50" : "border-l-transparent hover:bg-gray-50/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSession(session._id)}
                    aria-current={isSelected ? "true" : undefined}
                    className="flex-1 min-w-0 self-stretch text-left px-3 py-3 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rose-500"
                  >
                    <span className={`block text-xs font-bold wrap-break-word ${isSelected ? "text-rose-700" : "text-gray-800"}`}>
                      {session.name}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 font-semibold">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold uppercase tracking-wide whitespace-nowrap ${status.className}`}>
                        {status.icon}
                        {status.label}
                      </span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {new Date(session.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      {session.createdBy?.name && (
                        <span className="min-w-0 wrap-break-word">by {session.createdBy.name}</span>
                      )}
                    </span>
                  </button>

                  {(canExport || canDelete) && (
                    <div className="flex shrink-0 items-center gap-0.5 pr-2">
                      {canExport && (
                        <button
                          type="button"
                          onClick={() => onExportSession(session)}
                          className="grid h-10 w-10 place-items-center rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Export PDF Report"
                          aria-label={`Export PDF report for ${session.name}`}
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session._id)}
                          className="grid h-10 w-10 place-items-center rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete Session"
                          aria-label={`Delete session ${session.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
