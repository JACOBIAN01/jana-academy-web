import { Medal } from "lucide-react";

// Gold, silver and bronze. The place is always written beside the medal, so
// it is hidden from screen readers.
const METALS = {
  1: "text-zari-500",
  2: "text-stone-500",
  3: "text-amber-700",
} as const;

/** A medal for 1st, 2nd or 3rd place, in the matching metal. */
export default function PlaceMedal({ place, className = "h-4 w-4" }: { place: 1 | 2 | 3; className?: string }) {
  return <Medal aria-hidden="true" className={`shrink-0 ${METALS[place]} ${className}`} />;
}
