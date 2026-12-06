// Rules shared by the Quiz Arena controllers: a question's place in the quiz
// loop, the order questions are numbered in, and what players may see.
//
// A question moves draft → open → closed → revealed:
// - draft: prepared by the quiz master, hidden from players.
// - open: on players' screens and taking answers.
// - closed: still on screen, no longer taking answers; graders mark them.
// - revealed: the answer and explanation are shown to players.
//
// A question is "text" (players type an answer, graders mark it) or "choice"
// (players pick one option and the server marks it at once).

const QUESTION_STATUSES = ["draft", "open", "closed", "revealed"];
const QUESTION_TYPES = ["text", "choice"];
const STAFF_ROLES = ["Admin", "Super_Admin", "Quiz_Master"];

/** True for the roles that run quizzes and mark answers. */
function isQuizStaff(user) {
  return !!user && STAFF_ROLES.includes(user.role);
}

/**
 * The question's status. Questions saved before statuses existed only have
 * `isActive`; they were never drafts and never revealed.
 */
function questionStatus(question) {
  if (QUESTION_STATUSES.includes(question.status)) return question.status;
  return question.isActive ? "open" : "closed";
}

/** The question's type. Questions saved before types existed are typed-answer ones. */
function questionType(question) {
  return question.type === "choice" ? "choice" : "text";
}

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

/**
 * An answer reduced to what matters for matching: case, spaces, punctuation
 * and symbols are ignored, and Bengali digits count as English ones, so
 * "Rangoon.", " rangoon" and "RANGOON" all match. Bengali vowel signs are
 * kept: they change the word.
 */
function normalizeAnswer(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[০-৯]/g, (digit) => String(BENGALI_DIGITS.indexOf(digit)))
    .replace(/[\p{P}\p{S}\s\u200c\u200d]+/gu, "");
}

/**
 * The normalized forms of a typed-answer question's key and other accepted
 * answers. Graders see answers matching one of these suggested as correct.
 */
function matchKeys(question) {
  if (questionType(question) !== "text") return [];
  const keys = [question.answer, ...(question.acceptedAnswers || [])].map(normalizeAnswer).filter(Boolean);
  return [...new Set(keys)];
}

const time = (date) => (date ? new Date(date).getTime() : 0);

/** When the question was put in front of players. */
function askedAt(question) {
  return time(question.openedAt || question.releasedAt || question.createdAt);
}

/**
 * Questions in quiz order: those already asked, in the order they were
 * asked, then the drafts in the order the quiz master arranged them. A
 * question's number is its place in this list, so a draft opened early takes
 * the next number rather than keeping its planned one.
 */
function sortQuestions(questions) {
  const asked = [];
  const drafts = [];
  for (const question of questions) {
    (questionStatus(question) === "draft" ? drafts : asked).push(question);
  }
  asked.sort((a, b) => askedAt(a) - askedAt(b));
  drafts.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || time(a.createdAt) - time(b.createdAt));
  return [...asked, ...drafts];
}

/**
 * Whether players may see how their answers to this question were marked.
 * Marks stay hidden until the answer is revealed, so the reveal is the moment
 * players find out; once the quiz has ended every mark is shown.
 */
function gradesVisible(question, session) {
  return questionStatus(question) === "revealed" || (!!session && session.status === "Ended");
}

const plain = (doc) => (doc && typeof doc.toObject === "function" ? doc.toObject() : { ...doc });

/** Everything about a question, for quiz staff. */
function questionForStaff(question) {
  const q = plain(question);
  const type = questionType(q);
  const options = type === "choice" && Array.isArray(q.options) ? [...q.options] : [];
  return {
    _id: String(q._id),
    sessionId: String(q.sessionId),
    questionText: q.questionText,
    type,
    status: questionStatus(q),
    answer: q.answer || "",
    acceptedAnswers: type === "text" && Array.isArray(q.acceptedAnswers) ? [...q.acceptedAnswers] : [],
    matchKeys: matchKeys(q),
    options,
    correctOption: type === "choice" && Number.isInteger(q.correctOption) ? q.correctOption : null,
    // How many players picked each option, saved at the reveal.
    choiceCounts:
      type === "choice" && Array.isArray(q.choiceCounts) && q.choiceCounts.length === options.length
        ? [...q.choiceCounts]
        : null,
    explanation: q.explanation || "",
    // Where to load the picture from; the key in it is what lets people load it.
    image: q.imageKey ? `/api/v1/questions/${q._id}/image?k=${q.imageKey}` : null,
    imageAlt: q.imageKey ? q.imageAlt || "" : "",
    points: Number.isInteger(q.points) ? q.points : null,
    timeLimit: Number.isInteger(q.timeLimit) ? q.timeLimit : null,
    closesAt: q.closesAt || null,
    order: q.order ?? null,
    openedAt: q.openedAt || q.releasedAt || null,
    closedAt: q.closedAt || null,
    revealedAt: q.revealedAt || null,
    createdAt: q.createdAt || null,
  };
}

/**
 * What a player may see of a question that has been asked: the options to
 * pick from, but the answer, the correct option, the explanation and how
 * others answered only once the question is revealed. Graders' accepted
 * answers never leave the server. Never call this for a draft.
 */
function questionForPlayers(question) {
  const player = questionForStaff(question);
  delete player.order;
  delete player.acceptedAnswers;
  delete player.matchKeys;
  if (player.status !== "revealed") {
    delete player.answer;
    delete player.explanation;
    delete player.correctOption;
    delete player.choiceCounts;
  }
  return player;
}

/** An answer for graders, with its normalized form for grouping and suggestions. */
function answerForStaff(answer) {
  const a = plain(answer);
  return { ...a, choice: Number.isInteger(a.choice) ? a.choice : null, normalizedText: normalizeAnswer(a.answerText) };
}

/**
 * A player's own answer. Until marks are visible (see gradesVisible) it is
 * shown as not yet marked, whatever the graders have done.
 */
function answerForPlayer(answer, visible) {
  const a = plain(answer);
  return {
    _id: String(a._id),
    questionId: String(a.questionId),
    answerText: a.answerText,
    choice: Number.isInteger(a.choice) ? a.choice : null,
    isCorrect: visible ? (a.isCorrect ?? null) : null,
    pointsAwarded: visible ? a.pointsAwarded || 0 : 0,
    timeTaken: a.timeTaken,
    createdAt: a.createdAt,
  };
}

/**
 * Ranks leaderboard rows already sorted best first. Equal points and equal
 * time share a rank, and the next rank skips past them (1, 1, 3).
 */
function rankRows(rows) {
  let rank = 0;
  return rows.map((row, index) => {
    const previous = rows[index - 1];
    if (!previous || previous.points !== row.points || previous.time !== row.time) {
      rank = index + 1;
    }
    return { ...row, rank };
  });
}

module.exports = {
  QUESTION_STATUSES,
  QUESTION_TYPES,
  isQuizStaff,
  questionStatus,
  questionType,
  normalizeAnswer,
  matchKeys,
  sortQuestions,
  gradesVisible,
  questionForStaff,
  questionForPlayers,
  answerForStaff,
  answerForPlayer,
  rankRows,
};
