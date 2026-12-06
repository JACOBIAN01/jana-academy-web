import type { QuestionItem } from "./types";

const time = (date: string | null | undefined) => (date ? new Date(date).getTime() : 0);

/**
 * Questions in quiz order, the same rule the server uses: those already
 * asked, in the order they were asked, then the drafts as arranged. A
 * question's number is its place in this list.
 */
export function sortQuestions(questions: QuestionItem[]): QuestionItem[] {
  const asked = questions.filter((q) => q.status !== "draft");
  const drafts = questions.filter((q) => q.status === "draft");
  asked.sort((a, b) => time(a.openedAt ?? a.createdAt) - time(b.openedAt ?? b.createdAt));
  drafts.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || time(a.createdAt) - time(b.createdAt));
  return [...asked, ...drafts];
}

/** Points a correct answer earns when the question doesn't say. */
export const DEFAULT_POINTS = 10;

/** The most a correct answer can score; the server enforces the same limit. */
export const MAX_POINTS_PER_ANSWER = 100;

/** Typed points, or null unless a whole number from 0 to the maximum. */
export function parsePoints(text: string): number | null {
  const points = Number(text);
  return text.trim() !== "" && Number.isInteger(points) && points >= 0 && points <= MAX_POINTS_PER_ANSWER
    ? points
    : null;
}

export const STATUS_LABELS: Record<QuestionItem["status"], string> = {
  draft: "Not asked yet",
  open: "Taking answers",
  closed: "Answers closed",
  revealed: "Answer revealed",
};

/** How many options a choice question has; the server enforces the same. */
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;

/** Options are lettered A, B, C… for players and graders alike. */
export const optionLetter = (index: number) => String.fromCharCode(65 + index);

/** Time limits offered for a question, in seconds. */
export const TIME_LIMITS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 300];

export function timeLimitLabel(seconds: number) {
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = seconds / 60;
  if (Number.isInteger(minutes)) return minutes === 1 ? "1 minute" : `${minutes} minutes`;
  return `${Math.floor(minutes)} min ${seconds % 60} s`;
}

const ORDINAL_SUFFIXES: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
const ordinalRules = new Intl.PluralRules("en", { type: "ordinal" });

/** "st" for 1, "nd" for 2, "th" for 11 and so on. */
export const ordinalSuffix = (n: number) => ORDINAL_SUFFIXES[ordinalRules.select(n)] ?? "th";

/** 1st, 2nd, 3rd, 4th… */
export const ordinal = (n: number) => `${n}${ordinalSuffix(n)}`;
