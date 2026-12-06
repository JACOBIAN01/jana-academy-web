const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery, objectId } = require("./support");
const Session = require("../src/Schema/sessionSchema");
const Question = require("../src/Schema/questionSchema");
const Answer = require("../src/Schema/answerSchema");
const User = require("../src/Schema/userSchema");
const {
  createSession,
  startSession,
  endSession,
  getAllSessions,
  deleteSession,
} = require("../src/Controllers/session_controller");

const quizMaster = fakeDoc({ role: "Quiz_Master" });

const broadcasts = (req) =>
  req.emitted.filter((e) => e.room === "quiz-arena-room").map((e) => e.payload.type);

async function call(handler, reqOptions) {
  const req = mockReq({ mongoUser: quizMaster, ...reqOptions });
  const res = mockRes();
  await handler(req, res);
  return { req, res };
}

describe("getAllSessions", () => {
  it("names each session's creator without their email", async (t) => {
    const query = fakeQuery([]);
    t.mock.method(Session, "find", () => query);
    const { res } = await call(getAllSessions, {});
    assert.equal(res.statusCode, 200);
    assert.deepEqual(query.calls.find(([m]) => m === "populate"), ["populate", "createdBy", "name"]);
  });
});

describe("createSession", () => {
  it("needs a name", async (t) => {
    t.mock.method(Session, "findOne", async () => null);
    const { res } = await call(createSession, { body: { name: "   " } });
    assert.equal(res.statusCode, 400);
  });

  it("refuses while another session is live", async (t) => {
    t.mock.method(Session, "findOne", async () => fakeDoc({ status: "Started", isActive: true }));
    const create = t.mock.method(Session, "create", async () => {
      throw new Error("must not be called");
    });
    const { req, res } = await call(createSession, { body: { name: "Round 2" } });
    assert.equal(res.statusCode, 409);
    assert.equal(create.mock.callCount(), 0);
    assert.deepEqual(broadcasts(req), []);
  });

  it("retires older sessions, closes their questions and announces the new one", async (t) => {
    t.mock.method(Session, "findOne", async () => null);
    const retired = t.mock.method(Session, "updateMany", async () => ({}));
    const closed = t.mock.method(Question, "updateMany", async () => ({}));
    t.mock.method(Session, "create", async (fields) => fakeDoc(fields));

    const { req, res } = await call(createSession, { body: { name: "  Round 2 " } });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.session.name, "Round 2");
    assert.equal(res.body.session.status, "Created");
    assert.deepEqual(retired.mock.calls[0].arguments, [{ isActive: true }, { isActive: false }]);
    const [filter, update] = closed.mock.calls[0].arguments;
    assert.deepEqual(filter, { isActive: true });
    assert.equal(update.$set.status, "closed");
    assert.equal(update.$set.isActive, false);
    assert.ok(update.$set.closedAt instanceof Date);
    assert.deepEqual(broadcasts(req), ["session-created"]);
  });
});

describe("startSession", () => {
  const start = (t, session) => {
    t.mock.method(Session, "findById", async () => session);
    return call(startSession, { params: { id: String(session ? session._id : objectId()) } });
  };

  it("returns 404 for a missing session", async (t) => {
    const { res } = await start(t, null);
    assert.equal(res.statusCode, 404);
  });

  it("only starts the current session", async (t) => {
    const session = fakeDoc({ isActive: false, status: "Created" });
    const { res } = await start(t, session);
    assert.equal(res.statusCode, 400);
    assert.equal(session.status, "Created");
  });

  for (const status of ["Started", "Ended"]) {
    it(`does not restart a session that is ${status.toLowerCase()}`, async (t) => {
      const session = fakeDoc({ isActive: true, status });
      const { req, res } = await start(t, session);
      assert.equal(res.statusCode, 400);
      assert.equal(session.saved, 0);
      assert.deepEqual(broadcasts(req), []);
    });
  }

  it("starts a created session and announces it", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Created" });
    const { req, res } = await start(t, session);
    assert.equal(res.statusCode, 200);
    assert.equal(session.status, "Started");
    assert.ok(session.startTime instanceof Date);
    assert.equal(session.saved, 1);
    assert.deepEqual(broadcasts(req), ["session-started"]);
  });
});

describe("endSession", () => {
  it("does not end a session twice", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Ended" });
    t.mock.method(Session, "findById", async () => session);
    const { res } = await call(endSession, { params: { id: String(session._id) } });
    assert.equal(res.statusCode, 400);
    assert.equal(session.saved, 0);
  });

  it("ends the session, closes its open question and announces it", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    t.mock.method(Session, "findById", async () => session);
    const closed = t.mock.method(Question, "updateMany", async () => ({}));
    t.mock.method(Question, "find", async () => []);

    const { req, res } = await call(endSession, { params: { id: String(session._id) } });

    assert.equal(res.statusCode, 200);
    assert.equal(session.status, "Ended");
    assert.ok(session.endTime instanceof Date);
    const [filter, update] = closed.mock.calls[0].arguments;
    assert.deepEqual(filter, { sessionId: session._id, isActive: true });
    assert.deepEqual({ ...update.$set, closedAt: undefined }, {
      isActive: false,
      status: "closed",
      closedAt: undefined,
    });
    assert.deepEqual(broadcasts(req), ["session-ended"]);
  });

  it("adds every point still owed and tells each player their new total", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const questions = [fakeDoc({ sessionId: session._id }), fakeDoc({ sessionId: session._id })];
    const anita = objectId();
    const bikram = objectId();
    const answers = [
      // Correct, never revealed: its 10 points are owed.
      fakeDoc({ userId: anita, isCorrect: true, pointsAwarded: 10, pointsApplied: 0 }),
      // Revealed already: its points are in the total.
      fakeDoc({ userId: anita, isCorrect: true, pointsAwarded: 20, pointsApplied: 20 }),
      // Wrong: nothing owed.
      fakeDoc({ userId: bikram, isCorrect: false, pointsAwarded: 0, pointsApplied: 0 }),
    ];
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "updateMany", async () => ({}));
    t.mock.method(Question, "find", async () => questions);
    const found = t.mock.method(Answer, "find", async () => answers);
    const claimed = t.mock.method(Answer, "updateOne", async () => ({ matchedCount: 1, modifiedCount: 1 }));
    const changed = t.mock.method(User, "findOneAndUpdate", async () => ({ points: 90 }));

    const { req, res } = await call(endSession, { params: { id: String(session._id) } });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(found.mock.calls[0].arguments[0], { questionId: { $in: questions.map((q) => q._id) } });
    assert.equal(claimed.mock.callCount(), 1);
    assert.deepEqual(claimed.mock.calls[0].arguments[1], { $set: { pointsApplied: 10 } });
    assert.equal(changed.mock.callCount(), 1);
    assert.equal(changed.mock.calls[0].arguments[1][0].$set.points.$max[1].$add[1], 10);
    const notices = req.emitted.filter((e) => e.payload.type === "my-points");
    assert.deepEqual(
      notices.map((e) => [e.room, e.payload.points]),
      [[`quiz-user:${anita}`, 90]]
    );
  });
});

describe("deleteSession", () => {
  const superAdmin = fakeDoc({ role: "Super_Admin" });

  /** Stubs a session with the given questions, earnings and point updates. */
  function stubSession(t, { questionCount = 2, earned = [], changePoints } = {}) {
    const session = fakeDoc({ isActive: false, status: "Ended" });
    const questions = Array.from({ length: questionCount }, () => fakeDoc({ sessionId: session._id }));
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "find", async () => questions);
    const aggregate = t.mock.method(Answer, "aggregate", async () => earned);
    const answersDeleted = t.mock.method(Answer, "deleteMany", async () => ({}));
    t.mock.method(Question, "deleteMany", async () => ({}));
    t.mock.method(Session, "deleteOne", async () => ({}));
    const pointUpdates = t.mock.method(User, "findOneAndUpdate", changePoints || (async () => ({ points: 0 })));
    return { session, questions, aggregate, answersDeleted, pointUpdates };
  }

  it("takes back the points students earned in it, never below zero", async (t) => {
    const anika = objectId();
    const rahul = objectId();
    const { session, questions, aggregate, answersDeleted, pointUpdates } = stubSession(t, {
      earned: [
        { _id: anika, points: 30 },
        { _id: rahul, points: 10 },
      ],
    });

    const req = mockReq({ mongoUser: superAdmin, params: { id: String(session._id) } });
    const res = mockRes();
    await deleteSession(req, res);

    assert.equal(res.statusCode, 200);
    // Only the points that reached each total come back off it: those
    // applied, or for older answers those of a correct mark.
    const [pipeline] = aggregate.mock.calls[0].arguments;
    assert.deepEqual(pipeline[0].$match, { questionId: { $in: questions.map((q) => q._id) } });
    assert.deepEqual(pipeline[1].$group.points.$sum, {
      $ifNull: [
        "$pointsApplied",
        { $cond: [{ $eq: ["$isCorrect", true] }, { $ifNull: ["$pointsAwarded", 0] }, 0] },
      ],
    });
    assert.deepEqual(pipeline[2].$match, { points: { $gt: 0 } });
    assert.equal(answersDeleted.mock.callCount(), 1);
    assert.deepEqual(
      pointUpdates.mock.calls.map((c) => c.arguments[0]._id),
      [anika, rahul]
    );
    const [, update, options] = pointUpdates.mock.calls[0].arguments;
    assert.deepEqual(update, [
      { $set: { points: { $max: [0, { $add: [{ $ifNull: ["$points", 0] }, -30] }] } } },
    ]);
    assert.deepEqual(options, { new: true, updatePipeline: true, projection: { points: 1 } });
  });

  it("leaves points alone when the session had no questions", async (t) => {
    const { session, aggregate, pointUpdates } = stubSession(t, { questionCount: 0 });
    const res = mockRes();
    await deleteSession(mockReq({ mongoUser: superAdmin, params: { id: String(session._id) } }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(aggregate.mock.callCount(), 0);
    assert.equal(pointUpdates.mock.callCount(), 0);
  });

  it("still reports the session deleted if taking back points fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const { session } = stubSession(t, {
      earned: [{ _id: objectId(), points: 10 }],
      changePoints: async () => {
        throw new Error("database hiccup");
      },
    });
    const res = mockRes();
    await deleteSession(mockReq({ mongoUser: superAdmin, params: { id: String(session._id) } }), res);
    assert.equal(res.statusCode, 200);
  });
});
