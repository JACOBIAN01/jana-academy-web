// Rules shared by the Quiz Arena controllers: a question's place in the quiz
// loop, the order questions are numbered in, and what players may see.
//
// A question moves draft → open → closed → revealed:
// - draft: prepared by the quiz master, hidden from players.
// - open: on players' screens and taking answers.
// - closed: still on screen, no longer taking answers; graders mark them.
// - revealed: the answer and explanation are shown to players.

const QUESTION_STATUSES = ["draft", "open", "closed", "revealed"];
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
  return {
    _id: String(q._id),
    sessionId: String(q.sessionId),
    questionText: q.questionText,
    status: questionStatus(q),
    answer: q.answer || "",
    explanation: q.explanation || "",
    points: Number.isInteger(q.points) ? q.points : null,
    order: q.order ?? null,
    openedAt: q.openedAt || q.releasedAt || null,
    closedAt: q.closedAt || null,
    revealedAt: q.revealedAt || null,
    createdAt: q.createdAt || null,
  };
}

/**
 * What a player may see of a question that has been asked. The answer and
 * explanation only leave the server once the question is revealed. Never
 * call this for a draft.
 */
function questionForPlayers(question) {
  const player = questionForStaff(question);
  delete player.order;
  if (player.status !== "revealed") {
    delete player.answer;
    delete player.explanation;
  }
  return player;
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
  isQuizStaff,
  questionStatus,
  sortQuestions,
  gradesVisible,
  questionForStaff,
  questionForPlayers,
  answerForPlayer,
  rankRows,
};
