const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, objectId } = require("./support");
const Answer = require("../src/Schema/answerSchema");
const Question = require("../src/Schema/questionSchema");
const Session = require("../src/Schema/sessionSchema");
const { submitAnswer } = require("../src/Controllers/quiz_controller");

describe("submitAnswer", () => {
  for (const role of ["Quiz_Master", "Admin", "Super_Admin"]) {
    it(`does not take answers from staff (${role})`, async (t) => {
      const create = t.mock.method(Answer, "create", async () => {
        throw new Error("must not be called");
      });
      const res = mockRes();
      await submitAnswer(
        mockReq({
          body: { questionId: String(objectId()), answerText: "42" },
          mongoUser: fakeDoc({ role }),
        }),
        res
      );
      assert.equal(res.statusCode, 403);
      assert.equal(create.mock.callCount(), 0);
    });
  }

  it("refuses answers once the question is closed", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({ status: "closed", isActive: false, sessionId: session._id });
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Session, "findById", async () => session);
    const create = t.mock.method(Answer, "create", async () => {
      throw new Error("must not be called");
    });

    const res = mockRes();
    await submitAnswer(
      mockReq({
        body: { questionId: String(question._id), answerText: "42" },
        mongoUser: fakeDoc({ role: "User" }),
      }),
      res
    );
    assert.equal(res.statusCode, 400);
    assert.equal(create.mock.callCount(), 0);
  });

  it("takes a student's answer to the live question", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({
      status: "open",
      isActive: true,
      sessionId: session._id,
      releasedAt: new Date(),
    });
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Answer, "findOne", async () => null);
    const create = t.mock.method(Answer, "create", async (fields) => fakeDoc(fields));

    const student = fakeDoc({ role: "User", name: "Anita", email: "anita@example.com" });
    const req = mockReq({
      body: { questionId: String(question._id), answerText: " 42 " },
      mongoUser: student,
    });
    const res = mockRes();
    await submitAnswer(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(create.mock.calls[0].arguments[0].answerText, "42");
    // Its points join the total once the answer is revealed.
    assert.equal(create.mock.calls[0].arguments[0].pointsApplied, 0);
    assert.equal(res.body.answer.isCorrect, null);
    // Graders get the answer itself, with who sent it.
    const [event] = req.emitted;
    assert.equal(event.room, "quiz-arena-staff");
    assert.equal(event.payload.type, "answer-submitted");
    assert.equal(event.payload.answer.answerText, "42");
    assert.equal(event.payload.answer.userId.name, "Anita");
  });
});
