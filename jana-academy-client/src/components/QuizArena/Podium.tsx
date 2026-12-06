import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import UserPhoto from "../UI/UserPhoto";
import Paar from "../UI/Paar";
import type { LeaderboardRow } from "./types";

type Props = {
  /** Final standings, best first. */
  rows: LeaderboardRow[];
  currentUserId?: string;
};

// Each place's step: how tall, its metal, and where it stands (2nd, 1st, 3rd from the left).
const STEPS = {
  1: { height: "h-28 sm:h-36", tone: "bg-zari-500", order: "order-2", delay: 0.5 },
  2: { height: "h-20 sm:h-24", tone: "bg-stone-500", order: "order-1", delay: 0.25 },
  3: { height: "h-14 sm:h-16", tone: "bg-amber-700", order: "order-3", delay: 0 },
} as const;

const PLACE_NAMES = { 1: "First place", 2: "Second place", 3: "Third place" } as const;

// Ties share a step; past this many, the rest are counted.
const MAX_NAMES = 3;

/** The top three on a podium. Players tied on points and time share a step. */
export default function Podium({ rows, currentUserId }: Props) {
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const places = ([1, 2, 3] as const).map((place) => ({ place, people: rows.filter((r) => r.rank === place) }));

  return (
    <section aria-labelledby={titleId} className="overflow-hidden rounded-md border border-stone-200 bg-white">
      <Paar />
      <h3 id={titleId} className="mt-4 text-center font-display text-2xl text-stone-900">
        Winners
      </h3>
      {/* Read in order 1st, 2nd, 3rd; drawn 2nd, 1st, 3rd like a real podium. */}
      <ol className="mx-auto mt-4 grid max-w-2xl grid-cols-3 items-end gap-2 px-3 sm:gap-4 sm:px-6">
        {places.map(({ place, people }) => {
          const step = STEPS[place];
          if (people.length === 0) return <li key={place} aria-hidden="true" className={step.order} />;
          const shown = people.slice(0, MAX_NAMES);
          return (
            <li key={place} className={`flex min-w-0 flex-col items-center ${step.order}`}>
              <span className="sr-only">{PLACE_NAMES[place]}: </span>
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: reduceMotion ? 0 : step.delay + 0.35 }}
                className="mb-2 flex w-full flex-col items-center gap-1.5 text-center"
              >
                <span className="flex -space-x-2">
                  {shown.map((person) => (
                    <UserPhoto
                      key={person.userId}
                      src={person.photoURL}
                      className={`rounded-full border-2 border-white object-cover ${place === 1 ? "h-14 w-14" : "h-11 w-11"}`}
                    />
                  ))}
                </span>
                <span className="w-full space-y-0.5">
                  {shown.map((person) => (
                    <span key={person.userId} className="block text-sm font-semibold leading-snug text-stone-900 wrap-break-word">
                      {person.name}
                      {person.userId === currentUserId && (
                        <span className="ml-1 text-xs font-bold text-zari-700">(you)</span>
                      )}
                    </span>
                  ))}
                  {people.length > MAX_NAMES && (
                    <span className="block text-xs text-stone-600">and {people.length - MAX_NAMES} more</span>
                  )}
                </span>
                <span className="text-xs text-stone-600">
                  <span className="font-display text-base text-stone-900 tabular-nums">{people[0].points}</span> points
                </span>
              </motion.div>
              <motion.div
                aria-hidden="true"
                initial={reduceMotion ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.45, delay: reduceMotion ? 0 : step.delay, ease: [0.2, 0.8, 0.2, 1] }}
                className={`w-full origin-bottom rounded-t-sm ${step.tone} ${step.height}`}
              >
                <span className="block pt-2 text-center font-display text-3xl text-white sm:text-4xl">{place}</span>
              </motion.div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
