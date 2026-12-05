/**
 * A short line of kantha running stitch, the hand-quilting of Bengal, for
 * under a section heading. Purely decorative, so it is hidden from screen
 * readers. Give it a width, such as w-20 (five stitches).
 */
export default function Kantha({ className = "w-20" }: { className?: string }) {
  return <div aria-hidden="true" className={`kantha ${className}`} />;
}
