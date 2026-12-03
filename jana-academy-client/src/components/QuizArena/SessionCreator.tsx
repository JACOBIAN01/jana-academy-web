import { useState } from "react";
import { Plus, Play, Square, Activity } from "lucide-react";
import type { SessionItem } from "./QuizArenaSidebar";

interface SessionCreatorProps {
  activeSession: SessionItem | null;
  onCreateSession: (name: string) => Promise<void>;
  onStartSession: (id: string) => Promise<void>;
  onEndSession: (id: string) => Promise<void>;
  isQuizMasterOrAdmin: boolean;
}

export default function SessionCreator({
  activeSession,
  onCreateSession,
  onStartSession,
  onEndSession,
  isQuizMasterOrAdmin,
}: SessionCreatorProps) {
  const [sessionName, setSessionName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionName.trim()) return;
    setIsSubmitting(true);
    try {
      await onCreateSession(sessionName.trim());
      setSessionName("");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isQuizMasterOrAdmin) return null;

  return (
    <div className="bg-white border border-rose-100 rounded-3xl p-5 shadow-lg shadow-rose-50/50 flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-gray-150 pb-3">
        <Activity className="w-5 h-5 text-rose-600" />
        <h2 className="text-base font-bold text-gray-900">Quiz Master Controls</h2>
      </div>

      {activeSession && activeSession.status !== "Ended" ? (
        <div className="space-y-3.5">
          <div className="p-3 bg-rose-50/20 border border-rose-100/50 rounded-2xl">
            <span className="text-xs font-semibold text-gray-500 block">Active Session:</span>
            <span className="text-sm font-bold text-gray-900 mt-0.5 block">{activeSession.name}</span>
            <span className="text-[10px] text-gray-400 font-bold uppercase mt-1.5 block">
              Status: {activeSession.status}
            </span>
          </div>

          <div className="flex gap-3">
            {activeSession.status === "Created" && (
              <button
                onClick={() => onStartSession(activeSession._id)}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-2xl transition cursor-pointer shadow-md shadow-emerald-100"
              >
                <Play className="w-4 h-4 fill-white" />
                Start Session
              </button>
            )}

            {activeSession.status === "Started" && (
              <button
                onClick={() => onEndSession(activeSession._id)}
                className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-2xl transition cursor-pointer shadow-md shadow-red-100"
              >
                <Square className="w-4 h-4 fill-white" />
                End Session
              </button>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
              New Session Name
            </label>
            <input
              type="text"
              required
              value={sessionName}
              maxLength={120}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="E.g., Science Quiz - Round 1"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 focus:border-rose-500 focus:outline-none text-sm text-gray-800 font-semibold"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-rose-100"
          >
            <Plus className="w-4 h-4" />
            {isSubmitting ? "Creating..." : "Create Session"}
          </button>
        </form>
      )}
    </div>
  );
}
