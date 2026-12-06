/**
 * Dates in the Bengali calendar as kept in West Bengal: the traditional
 * panjika reckoning, where each month begins when the sun enters the next
 * sign of the (sidereal) zodiac, so months run 29 to 32 days and Poila
 * Boishakh falls on 14 or 15 April. (Bangladesh's revised calendar, with
 * fixed month lengths, is a different calendar.)
 *
 * The sun's position follows the Surya Siddhanta, as traditional Bengali
 * almanacs do, using the formulas in Reingold and Dershowitz, "Calendrical
 * Calculations" (the modern Hindu solar calendar). By the Bengal rule, a
 * month starts on the day after the sun changes sign (sankranti) if that
 * happens before midnight, and the day after that if it happens after.
 *
 * The almanacs place each sankranti a little later than the bare formula,
 * and judge it against a midnight half an hour before India's (Bangladesh
 * time); both are allowed for below. Checked against an almanac's month
 * starts for 1432 and 1433, Poila Boishakh 2023 to 2026, and West Bengal's
 * Manasa and Vishwakarma Puja holidays in 2026 (the last days of Shrabon
 * and Bhadro, which a plain midnight rule puts a day early).
 */

const MONTHS = [
  { bn: "বৈশাখ", en: "Boishakh" },
  { bn: "জ্যৈষ্ঠ", en: "Joishtho" },
  { bn: "আষাঢ়", en: "Asharh" },
  { bn: "শ্রাবণ", en: "Shrabon" },
  { bn: "ভাদ্র", en: "Bhadro" },
  { bn: "আশ্বিন", en: "Ashwin" },
  { bn: "কার্তিক", en: "Kartik" },
  { bn: "অগ্রহায়ণ", en: "Agrahayan" },
  { bn: "পৌষ", en: "Poush" },
  { bn: "মাঘ", en: "Magh" },
  { bn: "ফাল্গুন", en: "Falgun" },
  { bn: "চৈত্র", en: "Choitro" },
] as const;

const WEEKDAYS_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"] as const;

/** The six seasons, two months each, from Boishakh. */
const SEASONS = [
  { bn: "গ্রীষ্ম", en: "summer" },
  { bn: "বর্ষা", en: "monsoon" },
  { bn: "শরৎ", en: "autumn" },
  { bn: "হেমন্ত", en: "late autumn" },
  { bn: "শীত", en: "winter" },
  { bn: "বসন্ত", en: "spring" },
] as const;

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Writes the digits of a number in Bengali numerals. */
export const toBengaliDigits = (n: number | string) => String(n).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);

// --- The sun by the Surya Siddhanta -----------------------------------------

const SIDEREAL_YEAR = 365 + 279457 / 1080000;
const ANOMALISTIC_YEAR = 1577917828000 / (4320000000 - 387);
/** Midnight at Ujjain starting 18 February 3102 BCE (Julian): the Kali Yuga epoch, as a day count. */
const KALI_EPOCH = -1132959;
/** Creation was 1,955,880,000 sidereal years before the Kali epoch; this is how many anomalistic years that is. */
const ANOMALY_AT_EPOCH = (1955880000 * SIDEREAL_YEAR) / ANOMALISTIC_YEAR;
/** Day counts here are local time at Ujjain; India Standard Time is about 27 minutes ahead. */
const IST_AHEAD_OF_UJJAIN = 5.5 / 24 - (75 + 46 / 60 + 6 / 3600) / 360;
/** Days from 1 January of year 1 (the day count's start) to 1 January 1970. */
const DAYS_TO_1970 = 719163;

const fraction = (x: number) => x - Math.floor(x);

/** The Surya Siddhanta's sine table: 24 steps of 3°45′ per quadrant, rounded the traditional way. */
function sineTable(entry: number): number {
  const exact = 3438 * Math.sin((entry * 3.75 * Math.PI) / 180);
  const error = 0.215 * Math.sign(exact) * Math.sign(Math.abs(exact) - 1716);
  return Math.round(exact + error) / 3438;
}

/** Sine of an angle in degrees, read off the table with straight-line steps between entries. */
function tableSine(degrees: number): number {
  const entry = degrees / 3.75;
  const part = fraction(entry);
  return part * sineTable(Math.ceil(entry)) + (1 - part) * sineTable(Math.floor(entry));
}

/** The angle in degrees whose table sine is `amount`. */
function tableArcsine(amount: number): number {
  if (amount < 0) return -tableArcsine(-amount);
  let entry = 0;
  while (amount > sineTable(entry)) entry++;
  const below = sineTable(entry - 1);
  return 3.75 * (entry - 1 + (amount - below) / (sineTable(entry) - below));
}

/** The sun's sidereal longitude in degrees at `moment` (a day count at Ujjain). */
function solarLongitude(moment: number): number {
  const mean = 360 * fraction((moment - KALI_EPOCH) / SIDEREAL_YEAR);
  const anomaly = 360 * fraction((moment - KALI_EPOCH) / ANOMALISTIC_YEAR + ANOMALY_AT_EPOCH);
  const offset = tableSine(anomaly);
  const size = 14 / 360;
  const contraction = Math.abs(offset) * size * (1 / 42);
  const equation = tableArcsine(offset * (size - contraction));
  return (((mean - equation) % 360) + 360) % 360;
}

/**
 * Minutes after the bare Surya Siddhanta moment at which the almanacs put the
 * sun's entry into each sign, from Mesha (Boishakh) on. Measured from their
 * published sankranti times for 1432 and 1433; most of it is the part of the
 * equation of time due to the tilt of the earth's axis, which they apply.
 */
const ALMANAC_LAG_MINUTES = [2, 0, 9, 20, 22.5, 15, 5.5, 2.5, 8, 16, 17.5, 10];
/** The almanacs' midnight comes half an hour before India's. */
const MIDNIGHT_EARLIER_MINUTES = 30;

/** The Bengali month (1 = Boishakh) that a civil day in India belongs to. */
function monthOfDay(day: number): number {
  const midnight = day - IST_AHEAD_OF_UJJAIN;
  const sign = Math.floor(solarLongitude(midnight) / 30);
  // A sankranti this close before India's midnight is after midnight by the
  // almanacs, so its month starts a day later.
  const allowance = (ALMANAC_LAG_MINUTES[sign] + MIDNIGHT_EARLIER_MINUTES) / 1440;
  return Math.floor(solarLongitude(midnight - allowance) / 30) + 1;
}

// --- Dates -------------------------------------------------------------------

export type BengaliDate = {
  day: number;
  /** 1 = Boishakh … 12 = Choitro. */
  month: number;
  /** Bangabda (বঙ্গাব্দ). */
  year: number;
  monthName: { bn: string; en: string };
  weekday: string;
  season: { bn: string; en: string };
};

/** The Bengali date of a civil date, given as year, month (1–12) and day. */
export function bengaliDateOf(year: number, month: number, day: number): BengaliDate {
  const today = Date.UTC(year, month - 1, day) / 86400000 + DAYS_TO_1970;
  const bnMonth = monthOfDay(today);
  let first = today;
  while (monthOfDay(first - 1) === bnMonth) first--;
  // Poila Boishakh is in mid April, so Choitro and the months from January
  // belong to the year that began the April before.
  const bnYear = month >= 4 && bnMonth !== 12 ? year - 593 : year - 594;
  return {
    day: today - first + 1,
    month: bnMonth,
    year: bnYear,
    monthName: MONTHS[bnMonth - 1],
    weekday: WEEKDAYS_BN[new Date(Date.UTC(year, month - 1, day)).getUTCDay()],
    season: SEASONS[Math.floor((bnMonth - 1) / 2)],
  };
}

/** Today's date in India (the academy's day), as year, month (1–12) and day. */
export function todayInIndia(now = Date.now()): [number, number, number] {
  const india = new Date(now + 5.5 * 3600000);
  return [india.getUTCFullYear(), india.getUTCMonth() + 1, india.getUTCDate()];
}

/** Milliseconds until the next midnight in India, when the date changes. */
export function msUntilIndianMidnight(now = Date.now()): number {
  const ist = now + 5.5 * 3600000;
  return 86400000 - (ist % 86400000);
}
