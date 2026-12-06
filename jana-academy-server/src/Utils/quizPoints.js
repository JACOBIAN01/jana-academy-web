const Answer = require("../Schema/answerSchema");
const User = require("../Schema/userSchema");

// Points reach a player's total only once they may see their mark: at the
// question's reveal, or when the quiz ends. Until then a correct answer is
// marked but its points wait, so the Navbar total can't give the answer away.
// Each answer records in `pointsApplied` how many of its points are in the
// total, so marks, reveals and the end of a quiz each add them exactly once.

// How many times to retry an answer that was re-marked while its points were
// being added.
const SETTLE_ATTEMPTS = 3;

/** The points this answer has earned, whether or not players can see them yet. */
function earnedPoints(answer) {
  return answer.isCorrect === true ? answer.pointsAwarded || 0 : 0;
}

/**
 * The points of this answer already in its player's total. Answers saved
 * before points waited for the reveal have no `pointsApplied`: theirs were
 * added when they were marked.
 */
function appliedPoints(answer) {
  return typeof answer.pointsApplied === "number" ? answer.pointsApplied : earnedPoints(answer);
}

/**
 * Matches this answer only while it is as it was read: same mark, same points,
 * same points applied. Two writers can then never add the same points twice.
 */
function unchangedFilter(answer) {
  return {
    _id: answer._id,
    isCorrect: answer.isCorrect,
    pointsAwarded: answer.pointsAwarded,
    pointsApplied: typeof answer.pointsApplied === "number" ? answer.pointsApplied : { $exists: false },
  };
}

/**
 * Changes a player's total by `delta`, never below zero, in one atomic update
 * so changes for their other answers can't overwrite it. Returns the new
 * total, or undefined if the player no longer exists.
 */
async function changeUserPoints(userId, delta) {
  const user = await User.findOneAndUpdate(
    { _id: userId },
    [{ $set: { points: { $max: [0, { $add: [{ $ifNull: ["$points", 0] }, delta] }] } } }],
    { new: true, updatePipeline: true, projection: { points: 1 } }
  );
  return user ? user.points : undefined;
}

const SETTLE_FIELDS = { userId: 1, isCorrect: 1, pointsAwarded: 1, pointsApplied: 1 };

/**
 * Adds to each player's total the points of their answers matching `filter`
 * that aren't in it yet. Call it once players can see those marks. Returns
 * the new totals of the players whose total changed, by user id.
 */
async function settleVisiblePoints(filter) {
  const totals = new Map();
  let answers = await Answer.find(filter, SETTLE_FIELDS);
  for (let attempt = 0; attempt < SETTLE_ATTEMPTS && answers.length > 0; attempt += 1) {
    const changed = [];
    for (const answer of answers) {
      const target = earnedPoints(answer);
      const applied = appliedPoints(answer);
      if (target === applied) continue;
      const claimed = await Answer.updateOne(unchangedFilter(answer), { $set: { pointsApplied: target } });
      if (claimed.matchedCount === 0) {
        // Re-marked meanwhile: read it again and settle what it is now.
        changed.push(answer._id);
        continue;
      }
      const total = await changeUserPoints(answer.userId, target - applied);
      if (total !== undefined) totals.set(String(answer.userId), total);
    }
    answers = changed.length > 0 ? await Answer.find({ _id: { $in: changed } }, SETTLE_FIELDS) : [];
  }
  if (answers.length > 0) {
    console.error(`Quiz points: ${answers.length} answer(s) kept changing and were left unsettled`);
  }
  return totals;
}

module.exports = {
  earnedPoints,
  appliedPoints,
  unchangedFilter,
  changeUserPoints,
  settleVisiblePoints,
};
