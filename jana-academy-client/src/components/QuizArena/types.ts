// Shapes the Quiz Arena API returns (server Controllers/session_controller.js
// and quiz_controller.js, Utils/quizRules.js).

export type SessionStatus = "Created" | "Started" | "Ended";

export type SessionItem = {
  _id: string;
  name: string;
  status: SessionStatus;
  isActive: boolean;
  startTime?: string;
  endTime?: string;
  createdAt: string;
  createdBy?: { name: string };
  /** The question on players' screens. */
  currentQuestionId?: string | null;
  /** Every question in the quiz, drafts included. Only sent with one session's details. */
  totalQuestions?: number;
};

/**
 * draft: prepared, hidden from players. open: taking answers. closed: on
 * screen, answers stopped. revealed: the answer is shown to players.
 */
export type QuestionStatus = "draft" | "open" | "closed" | "revealed";

/** text: players type an answer and graders mark it. choice: players pick an option, marked at once. */
export type QuestionType = "text" | "choice";

export type QuestionItem = {
  _id: string;
  sessionId: string;
  questionText: string;
  type: QuestionType;
  status: QuestionStatus;
  /** Staff always; players only once revealed. For a choice question, the correct option's text. */
  answer?: string;
  explanation?: string;
  /** Staff only: other typed answers to count as correct. */
  acceptedAnswers?: string[];
  /** Staff only: the answer and accepted answers in matching form (see SubmissionItem.normalizedText). */
  matchKeys?: string[];
  /** A choice question's options; empty for typed answers. */
  options: string[];
  /** Staff always; players only once revealed. */
  correctOption?: number | null;
  /** How many players picked each option, saved at the reveal. */
  choiceCounts?: number[] | null;
  /** Points for a correct answer; null on questions from before points were set. */
  points: number | null;
  /** Where to load the question's picture from (a server path), or null. */
  image: string | null;
  /** Read out in place of the picture. */
  imageAlt: string;
  /** Seconds players have to answer; null for no limit. */
  timeLimit: number | null;
  /** When a timed question stops taking answers. */
  closesAt: string | null;
  /** A draft's place among the drafts (staff only). */
  order?: number | null;
  openedAt: string | null;
  closedAt: string | null;
  revealedAt: string | null;
  createdAt: string | null;
};

/** A player's own answer. isCorrect stays null until marks are shown. */
export type MyAnswer = {
  _id: string;
  questionId: string;
  answerText: string;
  /** The option picked, for a choice question. */
  choice?: number | null;
  isCorrect: boolean | null;
  pointsAwarded: number;
  timeTaken?: number;
  createdAt?: string;
};

/** An answer as graders see it. */
export type SubmissionItem = {
  _id: string;
  questionId: string;
  answerText: string;
  /** The option picked, for a choice question. */
  choice: number | null;
  /** The answer with case, spaces and punctuation stripped: equal forms are the same answer. */
  normalizedText: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  timeTaken?: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    photoURL?: string;
  };
};

export type LeaderboardRow = {
  userId: string;
  name: string;
  photoURL: string;
  points: number;
  correct: number;
  answered: number;
  /** Seconds spent on correct answers; less wins a tie. */
  time: number;
  rank: number;
};

export type Leaderboard = {
  rows: LeaderboardRow[];
  /** How many questions the totals include, and how many have been asked. */
  countedQuestions: number;
  askedQuestions: number;
};

/** Events the server sends on "quiz-event" (server Realtime/quizArena.js). */
export type QuizEvent =
  | {
      type: "session-created" | "session-started" | "session-ended" | "session-deleted";
      sessionId: string;
    }
  // Staff get the whole question; players get it without the answer until it is revealed.
  | {
      type: "question-updated";
      sessionId: string;
      question: QuestionItem;
      totalQuestions: number;
      /** The server's clock when sent, for countdowns. */
      serverTime?: number;
    }
  // Staff only from here down to my-answer-graded.
  | { type: "question-deleted"; sessionId: string; questionId: string; totalQuestions: number }
  | { type: "drafts-reordered"; sessionId: string; orders: { _id: string; order: number }[] }
  | { type: "answer-submitted"; sessionId: string; questionId: string; answer: SubmissionItem }
  | {
      type: "answer-graded";
      sessionId: string | null;
      questionId: string;
      answerId: string;
      isCorrect: boolean;
      pointsAwarded: number;
    }
  // Only the player whose answer was marked, once they may see the mark.
  | {
      type: "my-answer-graded";
      sessionId: string | null;
      questionId: string;
      answerId: string;
      isCorrect: boolean;
      pointsAwarded: number;
      /** The player's new points total, when it changed. */
      points?: number;
    }
  // Only that player: their new total once a quiz ends and its points count.
  | { type: "my-points"; sessionId: string; points: number };
