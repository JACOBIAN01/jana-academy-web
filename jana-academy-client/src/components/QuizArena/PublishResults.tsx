import { useEffect, useId, useState } from "react";
import { useUI } from "../../context/UIContext";
import { api, errorMessage } from "../../utils/api";
import ArenaDialog from "./ArenaDialog";
import type { LeaderboardRow, SessionItem } from "./types";

type Props = {
  session: SessionItem;
  /** Final standings, best first. */
  rows: LeaderboardRow[];
  onClose: () => void;
};

type Kind = "yearly" | "jaqpl";

// What Home's Results section keeps for each (server Schema/yearlyQuizSchema.js, jaqplSchema.js).
type YearlyResult = { _id: string; year: number; first: string; second: string; third: string };
type JaqplResult = { _id: string; year: number; champion: string; runner_up: string };

const KINDS: Record<Kind, { label: string; places: { field: string; label: string }[] }> = {
  yearly: {
    label: "Yearly Quiz",
    places: [
      { field: "first", label: "1st place" },
      { field: "second", label: "2nd place" },
      { field: "third", label: "3rd place" },
    ],
  },
  jaqpl: {
    label: "JAQPL final",
    places: [
      { field: "champion", label: "Champion" },
      { field: "runner_up", label: "Runner-up" },
    ],
  },
};

// The server's limits (Controllers/results_controller.js).
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const MAX_NAME_LENGTH = 200;

const field =
  "mt-1 block min-h-11 rounded-sm border border-field bg-white px-3 text-stone-900 focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-none";

/** The names in each of the top three places, players sharing a place joined with "&". */
function placeNames(rows: LeaderboardRow[]) {
  const ranks = [...new Set(rows.map((r) => r.rank))].sort((a, b) => a - b).slice(0, 3);
  const names = ranks.map((rank) =>
    rows
      .filter((r) => r.rank === rank)
      .map((r) => r.name)
      .join(" & ")
      .slice(0, MAX_NAME_LENGTH)
  );
  return [names[0] ?? "", names[1] ?? "", names[2] ?? ""];
}

/** Admins: put a quiz's winners on Home's Results section. */
export default function PublishResults({ session, rows, onClose }: Props) {
  const id = useId();
  const { addToast } = useUI();
  const [kind, setKind] = useState<Kind>("yearly");
  const [year, setYear] = useState(() =>
    String(new Date(session.endTime ?? session.startTime ?? session.createdAt).getFullYear())
  );
  const [names, setNames] = useState(() => placeNames(rows));
  const [published, setPublished] = useState<{ yearly: YearlyResult[]; jaqpl: JaqplResult[] } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // What Home shows now, to tell a new year from one that would be replaced.
  useEffect(() => {
    let ignore = false;
    Promise.all([
      api<YearlyResult[]>("/results/yearly", { auth: false }),
      api<JaqplResult[]>("/results/jaqpl", { auth: false }),
    ])
      .then(([yearly, jaqpl]) => {
        if (!ignore) setPublished({ yearly, jaqpl });
      })
      .catch((err) => {
        console.error("Failed to load Home's results:", err);
        if (!ignore) setLoadFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const { places } = KINDS[kind];
  const yearNumber = Number(year);
  const existing =
    kind === "yearly"
      ? published?.yearly.find((r) => r.year === yearNumber)
      : published?.jaqpl.find((r) => r.year === yearNumber);
  const existingNames = !existing
    ? []
    : "first" in existing
      ? [existing.first, existing.second, existing.third]
      : [existing.champion, existing.runner_up];
  const existingSummary = places.map((p, i) => `${p.label}: ${existingNames[i]}`).join("; ");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    const form = e.currentTarget;
    // Point at the field to fix.
    const fix = (name: string, message: string) => {
      setError(message);
      (form.elements.namedItem(name) as HTMLInputElement | null)?.focus();
    };
    if (!Number.isInteger(yearNumber) || yearNumber < MIN_YEAR || yearNumber > MAX_YEAR) {
      fix("year", `Enter a year between ${MIN_YEAR} and ${MAX_YEAR}.`);
      return;
    }
    const body: Record<string, string | number> = { year: yearNumber };
    for (const [i, place] of places.entries()) {
      const name = names[i].trim();
      if (!name) {
        fix(place.field, `Enter the ${place.label.toLowerCase()} name.`);
        return;
      }
      body[place.field] = name;
    }
    setError("");
    setSaving(true);
    try {
      await api(existing ? `/results/${kind}/${existing._id}` : `/results/${kind}`, {
        method: existing ? "PATCH" : "POST",
        body,
      });
      addToast(`Winners published to the ${KINDS[kind].label} results on Home.`, "success");
      onClose();
    } catch (err) {
      setError(errorMessage(err, "Couldn't publish the winners. Try again."));
      setSaving(false);
    }
  };

  return (
    <ArenaDialog title="Publish winners to Home" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-stone-600">
          Puts the winners of {session.name} in the Results section on the Home page. The names come from the
          final standings; change them if you need to.
        </p>

        <fieldset>
          <legend className="text-sm font-semibold text-stone-800">Which results</legend>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <label
                key={k}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-sm border border-stone-300 px-3 text-sm font-semibold text-stone-800 has-checked:border-laal-500 has-checked:bg-laal-50"
              >
                <input
                  type="radio"
                  name={`${id}-kind`}
                  value={k}
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  className="h-4 w-4 accent-laal-600"
                />
                {KINDS[k].label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-semibold text-stone-800">
          Year
          <input
            type="number"
            name="year"
            inputMode="numeric"
            min={MIN_YEAR}
            max={MAX_YEAR}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={`${field} w-32`}
          />
        </label>

        {places.map((place, i) => (
          <label key={place.field} className="block text-sm font-semibold text-stone-800">
            {place.label}
            <input
              type="text"
              name={place.field}
              value={names[i]}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => setNames((current) => current.map((n, j) => (j === i ? e.target.value : n)))}
              className={`${field} w-full`}
            />
          </label>
        ))}

        <div aria-live="polite" className="text-sm">
          {existing ? (
            <p className="rounded-sm border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              Home already shows a {KINDS[kind].label} result for {existing.year} ({existingSummary}). Publishing
              replaces it.
            </p>
          ) : loadFailed ? (
            <p className="text-stone-600">
              Couldn't check Home's results. If {year} is already there, publishing will say so.
            </p>
          ) : null}
        </div>

        {error && (
          <p role="alert" className="text-sm font-semibold text-laal-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="submit"
            disabled={saving || (!published && !loadFailed)}
            className="inline-flex min-h-12 items-center justify-center rounded-sm bg-laal-600 px-6 font-bold text-white transition hover:bg-laal-700 disabled:cursor-not-allowed disabled:bg-laal-300 cursor-pointer"
          >
            {saving ? "Publishing…" : existing ? "Replace and publish" : "Publish winners"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-12 items-center justify-center rounded-sm border border-stone-300 bg-white px-5 font-semibold text-stone-800 transition hover:border-laal-300 hover:text-laal-700 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </form>
    </ArenaDialog>
  );
}
