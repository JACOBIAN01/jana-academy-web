const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { fakeDoc, objectId } = require("./support");
const Answer = require("../src/Schema/answerSchema");
const User = require("../src/Schema/userSchema");
const { appliedPoints, unchangedFilter, settleVisiblePoints } = require("../src/Utils/quizPoints");

describe("quizPoints", () => {
  it("counts an older answer's points as added when it was marked", () => {
    assert.equal(appliedPoints({ isCorrect: true, pointsAwarded: 10 }), 10);
    assert.equal(appliedPoints({ isCorrect: false, pointsAwarded: 0 }), 0);
    assert.equal(appliedPoints({ isCorrect: true, pointsAwarded: 10, pointsApplied: 0 }), 0);
  });

  it("matches an answer only while it is as it was read", () => {
    const answer = { _id: objectId(), isCorrect: true, pointsAwarded: 10 };
    assert.deepEqual(unchangedFilter(answer), { ...answer, pointsApplied: { $exists: false } });
    assert.equal(unchangedFilter({ ...answer, pointsApplied: 0 }).pointsApplied, 0);
  });

  it("skips answers whose points are already in the total", async (t) => {
    t.mock.method(Answer, "find", async () => [
      fakeDoc({ userId: objectId(), isCorrect: true, pointsAwarded: 10, pointsApplied: 10 }),
      // Older answer: added when it was marked.
      fakeDoc({ userId: objectId(), isCorrect: true, pointsAwarded: 10 }),
      fakeDoc({ userId: objectId(), isCorrect: null, pointsAwarded: 0, pointsApplied: 0 }),
    ]);
    const claimed = t.mock.method(Answer, "updateOne", async () => ({ matchedCount: 1 }));
    const totals = await settleVisiblePoints({});
    assert.equal(claimed.mock.callCount(), 0);
    assert.equal(totals.size, 0);
  });

  it("settles an answer re-marked meanwhile as it is now, adding its points once", async (t) => {
    const userId = objectId();
    const before = fakeDoc({ userId, isCorrect: true, pointsAwarded: 10, pointsApplied: 0 });
    // A grader changed it to 25 points between our read and our write.
    const now = { ...before, pointsAwarded: 25 };
    const finds = [];
    t.mock.method(Answer, "find", async (filter) => {
      finds.push(filter);
      return finds.length === 1 ? [before] : [now];
    });
    const claimed = t.mock.method(Answer, "updateOne", async (filter) => ({
      matchedCount: filter.pointsAwarded === 25 ? 1 : 0,
    }));
    const added = t.mock.method(User, "findOneAndUpdate", async () => ({ points: 25 }));

    const totals = await settleVisiblePoints({ questionId: objectId() });

    assert.equal(claimed.mock.callCount(), 2);
    assert.deepEqual(finds[1], { _id: { $in: [before._id] } });
    assert.equal(added.mock.callCount(), 1);
    assert.equal(added.mock.calls[0].arguments[1][0].$set.points.$max[1].$add[1], 25);
    assert.equal(totals.get(String(userId)), 25);
  });

  it("gives up on an answer that keeps changing, and says so", async (t) => {
    const logged = t.mock.method(console, "error", () => {});
    const answer = fakeDoc({ userId: objectId(), isCorrect: true, pointsAwarded: 10, pointsApplied: 0 });
    t.mock.method(Answer, "find", async () => [answer]);
    t.mock.method(Answer, "updateOne", async () => ({ matchedCount: 0 }));
    const added = t.mock.method(User, "findOneAndUpdate", async () => ({ points: 0 }));
    await settleVisiblePoints({});
    assert.equal(added.mock.callCount(), 0);
    assert.equal(logged.mock.callCount(), 1);
  });
});
