const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

const toBengaliDigits = (n: number) => String(n).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);

/**
 * A round ink stamp, like the seal on a school certificate, with a Bengali
 * word and the year in Bengali numerals. The winner and year are written
 * beside it, so it is hidden from screen readers.
 */
export default function ChampionSeal({
  label,
  year,
  className = "h-20 w-20",
}: {
  /** In Bengali, such as চ্যাম্পিয়ন (champion) or প্রথম (first). */
  label: string;
  year: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      lang="bn"
      className={`grid shrink-0 -rotate-8 place-items-center rounded-full border-2 border-laal-700 text-laal-700 ${className}`}
    >
      <div className="flex h-[84%] w-[84%] flex-col items-center justify-center rounded-full border border-dashed border-laal-600 leading-tight">
        <span className="font-display text-[0.8125rem]">{label}</span>
        <span className="text-xs">{toBengaliDigits(year)}</span>
      </div>
    </div>
  );
}
