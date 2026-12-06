const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, objectId } = require("./support");
const Answer = require("../src/Schema/answerSchema");
const User = require("../src/Schema/userSchema");
const Question = require("../src/Schema/questionSchema");
const Session = require("../src/Schema/sessionSchema");
const { gradeAnswer } = require("../src/Controllers/quiz_controller");

const grader = fakeDoc({ role: "Quiz_Master" });

/**
 * Stubs the models for one grading. `stored` is the answer as it is in the
 * database; `conflict` makes the compare-and-set update find nothing. The
 * question is revealed unless `questionStatus` says otherwise, so the
 * student hears about the grade at once.
 */
function setup(
  t,
  { stored, conflict = false, studentPointsAfter = 0, questionStatus = "revealed", sessionStatus = "Started" }
) {
  const sessionId = objectId();
  const answer = stored && fakeDoc({ userId: objectId(), questionId: objectId(), ...stored });
  const userUpdates = [];
  const answerUpdates = [];

  t.mock.method(Answer, "findById", async () => answer);
  t.mock.method(Answer, "findOneAndUpdate", async (filter, update) => {
    answerUpdates.push({ filter, update });
    if (conflict) return null;
    Object.assign(answer, update.$set);
    return answer;
  });
  t.mock.method(User, "findOneAndUpdate", async (filter, pipeline, options) => {
    userUpdates.push({ filter, pipeline, options });
    return { points: studentPointsAfter };
  });
  t.mock.method(Question, "findById", async () => ({ sessionId, status: questionStatus }));
  t.mock.method(Session, "findById", async () => ({ _id: sessionId, status: sessionStatus }));

  return { answer, sessionId, userUpdates, answerUpdates };
}

async function grade(answerId, body) {
  const req = mockReq({ params: { id: String(answerId) }, body, mongoUser: grader });
  const res = mockRes();
  await gradeAnswer(req, res);
  return { req, res };
}

const pointsChange = (update) => update.pipeline[0].$set.points.$max[1].$add[1];
const studentEvent = (req) => req.emitted.find((e) => e.payload.type === "my-answer-graded");

describe("gradeAnswer", () => {
  it("needs isCorrect to be a boolean", async (t) => {
    const { answer } = setup(t, { stored: { isCorrect: null, pointsAwarded: 0 } });
    const { res } = await grade(answer._id, { isCorrect: "yes", points: 5 });
    assert.equal(res.statusCode, 400);
  });

  for (const points of [-1, 101, 1.5, "10", undefined]) {
    it(`rejects ${JSON.stringify(points)} points for a correct answer`, async (t) => {
      const { answer, answerUpdates } = setup(t, { stored: { isCorrect: null, pointsAwarded: 0 } });
      const { res } = await grade(answer._id, { isCorrect: true, points });
      assert.equal(res.statusCode, 400);
      assert.equal(answerUpdates.length, 0);
    });
  }

  it("ignores points when marking an answer incorrect", async (t) => {
    const { answer } = setup(t, { stored: { isCorrect: null, pointsAwarded: 0 } });
    const { res } = await grade(answer._id, { isCorrect: false, points: 999 });
    assert.equal(res.statusCode, 200);
    assert.equal(answer.pointsAwarded, 0);
  });

  it("returns 404 for a missing answer", async (t) => {
    setup(t, { stored: null });
    const { res } = await grade(objectId(), { isCorrect: true, points: 5 });
    assert.equal(res.statusCode, 404);
  });

  it("awards points on a first correct grade and tells the student", async (t) => {
    const { answer, sessionId, userUpdates } = setup(t, {
      stored: { isCorrect: null, pointsAwarded: 0 },
      studentPointsAfter: 40,
    });
    const { req, res } = await grade(answer._id, { isCorrect: true, points: 10 });

    assert.equal(res.statusCode, 200);
    assert.equal(userUpdates.length, 1);
    assert.equal(pointsChange(userUpdates[0]), 10);
    assert.deepEqual(userUpdates[0].options, {
      new: true,
      updatePipeline: true,
      projection: { points: 1 },
    });

    const event = studentEvent(req);
    assert.equal(event.room, `quiz-user:${answer.userId}`);
    assert.equal(event.payload.points, 40);
    assert.equal(event.payload.pointsAwarded, 10);
    assert.equal(event.payload.sessionId, String(sessionId));
    assert.ok(req.emitted.some((e) => e.room === "quiz-arena-staff" && e.payload.type === "answer-graded"));
  });

  it("keeps the grade and its points from the student until the answer is revealed", async (t) => {
    const { answer, userUpdates, answerUpdates } = setup(t, {
      stored: { isCorrect: null, pointsAwarded: 0, pointsApplied: 0 },
      questionStatus: "closed",
    });
    const { req, res } = await grade(answer._id, { isCorrect: true, points: 10 });

    assert.equal(res.statusCode, 200);
    assert.equal(studentEvent(req), undefined);
    // Marked correct, but the points wait for the reveal.
    assert.equal(userUpdates.length, 0);
    assert.deepEqual(answerUpdates[0].update.$set, { isCorrect: true, pointsAwarded: 10, pointsApplied: 0 });
    assert.equal(answerUpdates[0].filter.pointsApplied, 0);
    const staffEvent = req.emitted.find((e) => e.payload.type === "answer-graded");
    assert.equal(staffEvent.room, "quiz-arena-staff");
    assert.equal(staffEvent.payload.isCorrect, true);
    assert.equal(staffEvent.payload.pointsAwarded, 10);
  });

  it("tells the student at once once the quiz has ended", async (t) => {
    const { answer } = setup(t, {
      stored: { isCorrect: null, pointsAwarded: 0 },
      questionStatus: "closed",
      sessionStatus: "Ended",
    });
    const { req } = await grade(answer._id, { isCorrect: false });
    assert.equal(studentEvent(req).payload.isCorrect, false);
  });

  it("adds the points at once once the quiz has ended", async (t) => {
    const { answer, userUpdates, answerUpdates } = setup(t, {
      stored: { isCorrect: null, pointsAwarded: 0, pointsApplied: 0 },
      questionStatus: "closed",
      sessionStatus: "Ended",
      studentPointsAfter: 55,
    });
    const { req } = await grade(answer._id, { isCorrect: true, points: 15 });
    assert.equal(pointsChange(userUpdates[0]), 15);
    assert.equal(answerUpdates[0].update.$set.pointsApplied, 15);
    assert.equal(studentEvent(req).payload.points, 55);
  });

  it("leaves the total alone when an unrevealed correct answer is re-marked", async (t) => {
    // Revealed answers' points are in the total; this one's aren't yet.
    const { answer, userUpdates } = setup(t, {
      stored: { isCorrect: true, pointsAwarded: 10, pointsApplied: 0 },
      questionStatus: "closed",
    });
    await grade(answer._id, { isCorrect: false });
    assert.equal(userUpdates.length, 0);
  });

  it("treats an older answer's points as added when it was marked", async (t) => {
    // Saved before pointsApplied existed: its 10 points are already in the total.
    const { answer, userUpdates, answerUpdates } = setup(t, {
      stored: { isCorrect: true, pointsAwarded: 10 },
      questionStatus: "closed",
    });
    await grade(answer._id, { isCorrect: true, points: 10 });
    // Re-marked while marks are hidden, so its points step out until the reveal.
    assert.equal(pointsChange(userUpdates[0]), -10);
    assert.equal(answerUpdates[0].update.$set.pointsApplied, 0);
  });

  it("applies only the difference when a grade changes", async (t) => {
    const { answer, userUpdates } = setup(t, { stored: { isCorrect: true, pointsAwarded: 10 } });
    await grade(answer._id, { isCorrect: true, points: 25 });
    assert.equal(pointsChange(userUpdates[0]), 15);
  });

  it("takes the points back when a correct answer is marked incorrect", async (t) => {
    const { answer, userUpdates } = setup(t, { stored: { isCorrect: true, pointsAwarded: 10 } });
    await grade(answer._id, { isCorrect: false });
    assert.equal(pointsChange(userUpdates[0]), -10);
    // Never below zero.
    assert.equal(userUpdates[0].pipeline[0].$set.points.$max[0], 0);
  });

  it("leaves the total alone when the grade is unchanged", async (t) => {
    const { answer, userUpdates } = setup(t, { stored: { isCorrect: true, pointsAwarded: 10 } });
    const { req, res } = await grade(answer._id, { isCorrect: true, points: 10 });
    assert.equal(res.statusCode, 200);
    assert.equal(userUpdates.length, 0);
    assert.equal("points" in studentEvent(req).payload, false);
  });

  it("refuses a grade that raced with another one", async (t) => {
    const { answer, userUpdates, answerUpdates } = setup(t, {
      stored: { isCorrect: null, pointsAwarded: 0 },
      conflict: true,
    });
    const { req, res } = await grade(answer._id, { isCorrect: true, points: 10 });

    assert.equal(res.statusCode, 409);
    assert.equal(userUpdates.length, 0);
    assert.equal(req.emitted.length, 0);
    // The update only applies if the answer still has the grade we read.
    assert.deepEqual(answerUpdates[0].filter, {
      _id: answer._id,
      isCorrect: null,
      pointsAwarded: 0,
      pointsApplied: { $exists: false },
    });
  });
});
