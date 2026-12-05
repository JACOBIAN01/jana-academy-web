/**
 * The loading sign: an alpona (the rice-paste floor drawing made at
 * festivals) turning slowly, with what is loading written under it. The
 * written label is what screen readers announce.
 */
export default function AlponaLoader({ label, className = "py-8" }: { label: string; className?: string }) {
  return (
    <div role="status" className={`flex flex-col items-center gap-3 text-center ${className}`}>
      <div aria-hidden="true" className="relative h-14 w-14">
        <div className="alpona-ring" />
        <div className="alpona-petals" />
        <div className="absolute inset-[34%] rounded-full border-2 border-zari-400 bg-white" />
        <div className="absolute inset-[44%] rounded-full bg-laal-600" />
      </div>
      <p className="text-sm font-medium text-stone-500">{label}</p>
    </div>
  );
}
