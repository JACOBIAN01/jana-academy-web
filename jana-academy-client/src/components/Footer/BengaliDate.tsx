import { useEffect, useState } from "react";
import { bengaliDateOf, msUntilIndianMidnight, toBengaliDigits, todayInIndia } from "../../utils/bengaliCalendar";

const isoDate = ([year, month, day]: [number, number, number]) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const indianToday = () => isoDate(todayInIndia());

/** Today's date in the Bengali calendar, by the academy's clock: it turns over at midnight in India. */
export default function BengaliDate() {
  const [today, setToday] = useState(indianToday);

  useEffect(() => {
    const refresh = () => setToday(indianToday());
    // A second past midnight, and again on coming back to the tab, since a
    // sleeping computer can hold the timer up.
    const timer = window.setTimeout(refresh, msUntilIndianMidnight() + 1000);
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [today]);

  const [year, month, day] = today.split("-").map(Number);
  const date = bengaliDateOf(year, month, day);

  return (
    <p className="mb-3">
      <time dateTime={today} lang="bn" className="block font-display text-lg text-stone-800">
        আজ {date.weekday}, {toBengaliDigits(date.day)} {date.monthName.bn} {toBengaliDigits(date.year)}
      </time>
      <span className="block text-xs text-stone-600">
        {date.day} {date.monthName.en} {date.year} in the Bengali calendar, {date.season.en}
      </span>
    </p>
  );
}
