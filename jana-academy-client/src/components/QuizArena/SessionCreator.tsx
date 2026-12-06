import { useId, useState } from "react";
import { Plus } from "lucide-react";
import type { SessionItem } from "./types";

interface Props {
  /** The current quiz, if there is one. */
  liveSession: SessionItem | null;
  /** Resolves to true once created; the typed name is kept when it fails. */
  onCreateSession: (name: string) => Promise<boolean>;
}

/** Starts a new quiz for the quiz master to prepare. */
export default function SessionCreator({ liveSession, onCreateSession }: Props) {
  const fieldId = useId();
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (await onCreateSession(name.trim())) setName("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section aria-labelledby={`${fieldId}-title`} className="rounded-md border border-stone-200 bg-white p-5">
      <h2 id={`${fieldId}-title`} className="font-display text-lg text-stone-900">
        New quiz
      </h2>
      {liveSession?.status === "Started" ? (
        <p className="mt-2 text-sm text-stone-600">
          End {liveSession.name} before creating a new quiz.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div className="space-y-1">
            <label htmlFor={`${fieldId}-name`} className="block text-sm font-bold text-stone-800">
              Quiz name
            </label>
            <input
              id={`${fieldId}-name`}
              type="text"
              required
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              aria-describedby={`${fieldId}-hint`}
              className="min-h-11 w-full rounded-sm border border-field px-3.5 text-base text-stone-800 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden sm:text-sm"
            />
            <p id={`${fieldId}-hint`} className="text-sm text-stone-600">
              {liveSession?.status === "Created"
                ? `It replaces ${liveSession.name}, which hasn't started, as the current quiz.`
                : "It becomes the current quiz: players see that it starts soon. Add its questions, then start it when everyone is ready."}
            </p>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-laal-600 font-bold text-white transition hover:bg-laal-700 disabled:bg-laal-300 cursor-pointer"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {isSubmitting ? "Creating…" : "Create quiz"}
          </button>
        </form>
      )}
    </section>
  );
}
