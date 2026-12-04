const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery, objectId } = require("./support");
const Session = require("../src/Schema/sessionSchema");
const Question = require("../src/Schema/questionSchema");
const {
  createSession,
  startSession,
  endSession,
  getAllSessions,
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
    assert.deepEqual(closed.mock.calls[0].arguments, [{ isActive: true }, { isActive: false }]);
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

    const { req, res } = await call(endSession, { params: { id: String(session._id) } });

    assert.equal(res.statusCode, 200);
    assert.equal(session.status, "Ended");
    assert.ok(session.endTime instanceof Date);
    assert.deepEqual(closed.mock.calls[0].arguments, [
      { sessionId: session._id, isActive: true },
      { isActive: false },
    ]);
    assert.deepEqual(broadcasts(req), ["session-ended"]);
  });
});
