/**
 * The woven red border of a laal paar sari: the site's signature band. Use it
 * along the edge of the menu bar, the footer and featured blocks, not as a
 * divider between ordinary content. `edge` says which edge of the block it
 * runs along, so the wide stripe always faces outward.
 */
export default function Paar({ edge = "top", className = "" }: { edge?: "top" | "bottom"; className?: string }) {
  return <div aria-hidden="true" className={`paar ${edge === "bottom" ? "paar-bottom" : ""} ${className}`} />;
}
