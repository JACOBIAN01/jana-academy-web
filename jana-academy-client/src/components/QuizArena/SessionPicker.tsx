import { useId } from "react";
import type { SessionItem } from "./types";

type Props = {
  sessions: SessionItem[];
  selectedSessionId: string | null;
  onPick: (id: string) => void;
};

const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Chooses which quiz's answers or standings to show. */
export default function SessionPicker({ sessions, selectedSessionId, onPick }: Props) {
  const id = useId();
  if (sessions.length < 2) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <label htmlFor={id} className="text-sm font-semibold text-stone-700">
        Quiz
      </label>
      <select
        id={id}
        value={selectedSessionId ?? ""}
        onChange={(e) => onPick(e.target.value)}
        className="min-h-11 min-w-0 max-w-full flex-1 rounded-sm border border-field bg-white px-3 text-base text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden sm:flex-none sm:text-sm"
      >
        {sessions.map((s) => (
          <option key={s._id} value={s._id}>
            {s.name}, {dateOf(s.createdAt)}
            {s.isActive ? " (current)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
