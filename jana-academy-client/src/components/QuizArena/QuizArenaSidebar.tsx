import { Calendar, Layers, Trash2 } from "lucide-react";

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
  role?: string | null;
}

export default function QuizArenaSidebar({
  sessions,
  selectedSessionId,
  onSelectSession,
  onDeleteSession,
  role,
}: QuizArenaSidebarProps) {
  return (
    <aside className="w-full md:w-64 bg-white border border-rose-100 rounded-3xl p-5 shadow-lg shadow-rose-50/50 flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-gray-150 pb-3">
        <Layers className="w-5 h-5 text-rose-600" />
        <h2 className="text-base font-bold text-gray-900">Quiz Sessions</h2>
      </div>

      <div className="flex flex-col gap-2 overflow-y-auto max-h-[350px] md:max-h-[500px] scrollbar-hide pr-1">
        {sessions.length === 0 ? (
          <div className="text-center py-6 text-xs text-gray-400 font-semibold">
            No quiz sessions found.
          </div>
        ) : (
          sessions.map((session) => {
            const isSelected = selectedSessionId === session._id;
            return (
              <button
                key={session._id}
                onClick={() => onSelectSession(session._id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? "bg-rose-50 border-rose-200 shadow-sm"
                    : "bg-gray-50/50 hover:bg-gray-50 border-gray-150/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`text-xs font-bold truncate ${isSelected ? "text-rose-700" : "text-gray-800"}`}>
                      {session.name}
                    </span>
                    {session.isActive && session.status !== "Ended" && (
                      <span className="flex h-2 w-2 relative flex-shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                    )}
                  </div>
                  {role === "Super_Admin" && onDeleteSession && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session._id);
                      }}
                      className="p-1 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer flex-shrink-0"
                      title="Delete Session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[9px] text-gray-400 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(session.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[8px] ${
                      session.status === "Ended"
                        ? "bg-gray-200/80 text-gray-500"
                        : session.status === "Started"
                        ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                        : "bg-amber-50 text-amber-600 border border-amber-100"
                    }`}
                  >
                    {session.status}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
