const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery, objectId } = require("./support");
const Session = require("../src/Schema/sessionSchema");
const Question = require("../src/Schema/questionSchema");
const Answer = require("../src/Schema/answerSchema");
const User = require("../src/Schema/userSchema");
const rules = require("../src/Utils/quizRules");
const {
  createQuestion,
  updateQuestion,
  deleteQuestion,
  openQuestion,
  closeQuestion,
  revealQuestion,
} = require("../src/Controllers/quiz_controller");
const { getSessionDetails, getSessionLeaderboard } = require("../src/Controllers/session_controller");

const quizMaster = fakeDoc({ role: "Quiz_Master" });
const player = fakeDoc({ role: "User" });

async function call(handler, reqOptions) {
  const req = mockReq({ mongoUser: quizMaster, ...reqOptions });
  const res = mockRes();
  await handler(req, res);
  return { req, res };
}

const sentTo = (req, room) => req.emitted.filter((e) => e.room === room).map((e) => e.payload);

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000);

describe("quizRules", () => {
  it("works out the status of questions saved before statuses existed", () => {
    assert.equal(rules.questionStatus({ isActive: true }), "open");
    assert.equal(rules.questionStatus({ isActive: false }), "closed");
    assert.equal(rules.questionStatus({ status: "draft", isActive: false }), "draft");
  });

  it("numbers asked questions in the order they were asked, then the drafts as arranged", () => {
    const questions = [
      { _id: "d2", status: "draft", order: 2 },
      { _id: "second", status: "closed", openedAt: minutesAgo(5) },
      { _id: "d1", status: "draft", order: 1 },
      // Prepared fourth but opened first: it is question 1.
      { _id: "first", status: "revealed", order: 4, openedAt: minutesAgo(10) },
      { _id: "old", isActive: false, releasedAt: minutesAgo(60) },
    ];
    assert.deepEqual(
      rules.sortQuestions(questions).map((q) => q._id),
      ["old", "first", "second", "d1", "d2"]
    );
  });

  it("only shows marks after the reveal or the end of the quiz", () => {
    const live = { status: "Started" };
    assert.equal(rules.gradesVisible({ status: "closed" }, live), false);
    assert.equal(rules.gradesVisible({ status: "revealed" }, live), true);
    assert.equal(rules.gradesVisible({ status: "closed" }, { status: "Ended" }), true);
  });

  it("keeps the answer from players until the reveal", () => {
    const question = { _id: objectId(), sessionId: objectId(), questionText: "Q", answer: "A", explanation: "E", order: 3 };
    const closed = rules.questionForPlayers({ ...question, status: "closed" });
    assert.equal("answer" in closed, false);
    assert.equal("explanation" in closed, false);
    assert.equal("order" in closed, false);
    const revealed = rules.questionForPlayers({ ...question, status: "revealed" });
    assert.equal(revealed.answer, "A");
    assert.equal(revealed.explanation, "E");
  });

  it("shows a player's answer as not yet marked until marks are visible", () => {
    const answer = { _id: objectId(), questionId: objectId(), answerText: "x", isCorrect: true, pointsAwarded: 10 };
    assert.deepEqual(
      [rules.answerForPlayer(answer, false).isCorrect, rules.answerForPlayer(answer, false).pointsAwarded],
      [null, 0]
    );
    assert.equal(rules.answerForPlayer(answer, true).pointsAwarded, 10);
  });

  it("gives tied players the same rank and skips past them", () => {
    const ranked = rules.rankRows([
      { points: 30, time: 40 },
      { points: 20, time: 15 },
      { points: 20, time: 15 },
      { points: 20, time: 50 },
    ]);
    assert.deepEqual(ranked.map((r) => r.rank), [1, 2, 2, 4]);
  });
});

describe("createQuestion", () => {
  const stub = (t, session, { openExists = false } = {}) => {
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "exists", async () => (openExists ? { _id: objectId() } : null));
    t.mock.method(Question, "findOne", () => fakeQuery({ order: 4 }));
    t.mock.method(Question, "countDocuments", async () => 5);
    const created = t.mock.method(Question, "create", async (fields) => fakeDoc(fields));
    const pointed = t.mock.method(Session, "updateOne", async () => ({}));
    return { created, pointed };
  };

  it("adds a draft with its answer to the end of the quiz, telling only staff", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Created" });
    const { created, pointed } = stub(t, session);
    const { req, res } = await call(createQuestion, {
      params: { sessionId: String(session._id) },
      body: { questionText: " Who? ", answer: "Ashwini Kumar Dutta", points: 20 },
    });

    assert.equal(res.statusCode, 201);
    const fields = created.mock.calls[0].arguments[0];
    assert.equal(fields.status, "draft");
    assert.equal(fields.isActive, false);
    assert.equal(fields.order, 5);
    assert.equal(fields.questionText, "Who?");
    assert.equal(fields.points, 20);
    assert.equal(pointed.mock.callCount(), 0);
    assert.equal(sentTo(req, "quiz-arena-staff")[0].question.answer, "Ashwini Kumar Dutta");
    assert.deepEqual(sentTo(req, "quiz-arena-players"), []);
  });

  it("opens a question at once when asked to, without its answer for players", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const { created, pointed } = stub(t, session);
    const { req, res } = await call(createQuestion, {
      params: { sessionId: String(session._id) },
      body: { questionText: "Who?", answer: "Dutta", open: true },
    });

    assert.equal(res.statusCode, 201);
    const fields = created.mock.calls[0].arguments[0];
    assert.equal(fields.status, "open");
    assert.equal(fields.points, 10);
    assert.ok(fields.openedAt instanceof Date);
    assert.equal(String(pointed.mock.calls[0].arguments[1].currentQuestionId), res.body.question._id);
    const [forPlayers] = sentTo(req, "quiz-arena-players");
    assert.equal(forPlayers.question.status, "open");
    assert.equal("answer" in forPlayers.question, false);
    assert.equal(forPlayers.totalQuestions, 5);
  });

  it("won't open a second question while one is open", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const { created } = stub(t, session, { openExists: true });
    const { res } = await call(createQuestion, {
      params: { sessionId: String(session._id) },
      body: { questionText: "Who?", open: true },
    });
    assert.equal(res.statusCode, 409);
    assert.equal(created.mock.callCount(), 0);
  });

  it("won't add questions to a quiz that has ended", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Ended" });
    const { created } = stub(t, session);
    const { res } = await call(createQuestion, {
      params: { sessionId: String(session._id) },
      body: { questionText: "Who?" },
    });
    assert.equal(res.statusCode, 400);
    assert.equal(created.mock.callCount(), 0);
  });

  for (const points of [-1, 101, 2.5, "10"]) {
    it(`rejects ${JSON.stringify(points)} points`, async (t) => {
      const session = fakeDoc({ isActive: true, status: "Created" });
      const { created } = stub(t, session);
      const { res } = await call(createQuestion, {
        params: { sessionId: String(session._id) },
        body: { questionText: "Who?", points },
      });
      assert.equal(res.statusCode, 400);
      assert.equal(created.mock.callCount(), 0);
    });
  }
});

describe("updateQuestion", () => {
  it("won't change the wording of a question players have seen", async (t) => {
    const question = fakeDoc({ status: "closed", questionText: "Old", sessionId: objectId() });
    t.mock.method(Question, "findById", async () => question);
    const update = t.mock.method(Question, "findOneAndUpdate", async () => question);
    const { res } = await call(updateQuestion, {
      params: { id: String(question._id) },
      body: { questionText: "New" },
    });
    assert.equal(res.statusCode, 409);
    assert.equal(update.mock.callCount(), 0);
  });

  it("lets the answer be corrected before the reveal", async (t) => {
    const question = fakeDoc({ status: "closed", questionText: "Q", sessionId: objectId() });
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Question, "countDocuments", async () => 1);
    const update = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
    const { res } = await call(updateQuestion, {
      params: { id: String(question._id) },
      body: { answer: "Rangoon" },
    });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: question._id, status: "closed" });
    assert.equal(res.body.question.answer, "Rangoon");
  });

  it("won't change anything after the reveal", async (t) => {
    const question = fakeDoc({ status: "revealed", sessionId: objectId() });
    t.mock.method(Question, "findById", async () => question);
    const { res } = await call(updateQuestion, {
      params: { id: String(question._id) },
      body: { explanation: "Because" },
    });
    assert.equal(res.statusCode, 409);
  });
});

describe("deleteQuestion", () => {
  it("only deletes questions that haven't been asked", async (t) => {
    const question = fakeDoc({ status: "open", sessionId: objectId() });
    t.mock.method(Question, "findById", async () => question);
    const remove = t.mock.method(Question, "deleteOne", async () => ({ deletedCount: 1 }));
    const { res } = await call(deleteQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 409);
    assert.equal(remove.mock.callCount(), 0);
  });
});

describe("openQuestion", () => {
  const stub = (t, { question, session, openExists = false }) => {
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "exists", async () => (openExists ? { _id: objectId() } : null));
    t.mock.method(Question, "countDocuments", async () => 3);
    const update = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
    const pointed = t.mock.method(Session, "updateOne", async () => ({}));
    return { update, pointed };
  };

  it("opens a draft and makes it the current question", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({ status: "draft", sessionId: session._id, questionText: "Q", answer: "A" });
    const { update, pointed } = stub(t, { question, session });

    const { req, res } = await call(openQuestion, { params: { id: String(question._id) } });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: question._id, status: "draft" });
    const change = update.mock.calls[0].arguments[1].$set;
    assert.equal(change.status, "open");
    assert.equal(change.isActive, true);
    assert.equal(change.openedAt, change.releasedAt);
    assert.equal(String(pointed.mock.calls[0].arguments[1].currentQuestionId), String(question._id));
    assert.equal("answer" in sentTo(req, "quiz-arena-players")[0].question, false);
  });

  it("needs the quiz to have started", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Created" });
    const question = fakeDoc({ status: "draft", sessionId: session._id });
    const { update } = stub(t, { question, session });
    const { res } = await call(openQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 400);
    assert.equal(update.mock.callCount(), 0);
  });

  it("refuses while another question is open", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({ status: "draft", sessionId: session._id });
    const { update } = stub(t, { question, session, openExists: true });
    const { res } = await call(openQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 409);
    assert.equal(update.mock.callCount(), 0);
  });

  it("reports a clash caught by the database as a conflict", async (t) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({ status: "draft", sessionId: session._id });
    stub(t, { question, session });
    Question.findOneAndUpdate.mock.mockImplementation(async () => {
      throw Object.assign(new Error("duplicate key"), { code: 11000 });
    });
    const { res } = await call(openQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 409);
  });
});

describe("closeQuestion", () => {
  it("closes only an open question", async (t) => {
    const update = t.mock.method(Question, "findOneAndUpdate", async () => null);
    t.mock.method(Question, "exists", async () => ({ _id: objectId() }));
    const { res } = await call(closeQuestion, { params: { id: String(objectId()) } });
    assert.equal(res.statusCode, 409);
    assert.equal(update.mock.calls[0].arguments[0].status, "open");
  });
});

describe("revealQuestion", () => {
  const stub = (t, { question, sessionStatus = "Started", marked = [] }) => {
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Question, "countDocuments", async () => 2);
    const update = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
    t.mock.method(Session, "findById", async () => ({ status: sessionStatus }));
    t.mock.method(Answer, "find", async () => marked);
    t.mock.method(User, "find", async () => marked.map((a) => ({ _id: a.userId, points: 70 })));
    return { update };
  };

  it("needs the answer to have been written down", async (t) => {
    const question = fakeDoc({ status: "closed", sessionId: objectId(), answer: "" });
    const { update } = stub(t, { question });
    const { res } = await call(revealQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 400);
    assert.equal(update.mock.callCount(), 0);
  });

  it("needs answers to be closed first", async (t) => {
    const question = fakeDoc({ status: "open", sessionId: objectId(), answer: "A" });
    const { update } = stub(t, { question });
    const { res } = await call(revealQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 409);
    assert.equal(update.mock.callCount(), 0);
  });

  it("shows players the answer and tells each marked player their result", async (t) => {
    const question = fakeDoc({ status: "closed", sessionId: objectId(), answer: "Rangoon", explanation: "Burma" });
    const marked = [
      { _id: objectId(), userId: objectId(), isCorrect: true, pointsAwarded: 10 },
      { _id: objectId(), userId: objectId(), isCorrect: false, pointsAwarded: 0 },
    ];
    stub(t, { question, marked });

    const { req, res } = await call(revealQuestion, { params: { id: String(question._id) } });

    assert.equal(res.statusCode, 200);
    const [forPlayers] = sentTo(req, "quiz-arena-players");
    assert.equal(forPlayers.question.answer, "Rangoon");
    assert.equal(forPlayers.question.explanation, "Burma");
    const results = req.emitted.filter((e) => e.payload.type === "my-answer-graded");
    assert.deepEqual(
      results.map((e) => [e.room, e.payload.isCorrect, e.payload.points]),
      [
        [`quiz-user:${marked[0].userId}`, true, 70],
        [`quiz-user:${marked[1].userId}`, false, 70],
      ]
    );
  });

  it("adds the points of correct answers before telling players their totals", async (t) => {
    const question = fakeDoc({ status: "closed", sessionId: objectId(), answer: "A" });
    const marked = [
      { _id: objectId(), userId: objectId(), isCorrect: true, pointsAwarded: 10, pointsApplied: 0 },
      { _id: objectId(), userId: objectId(), isCorrect: false, pointsAwarded: 0, pointsApplied: 0 },
    ];
    stub(t, { question, marked });
    const order = [];
    const claimed = t.mock.method(Answer, "updateOne", async () => {
      order.push("claim");
      return { matchedCount: 1, modifiedCount: 1 };
    });
    const changed = t.mock.method(User, "findOneAndUpdate", async () => {
      order.push("add");
      return { points: 70 };
    });

    const { req, res } = await call(revealQuestion, { params: { id: String(question._id) } });

    assert.equal(res.statusCode, 200);
    // Only the correct answer had points waiting.
    assert.equal(claimed.mock.callCount(), 1);
    assert.deepEqual(claimed.mock.calls[0].arguments, [
      { _id: marked[0]._id, isCorrect: true, pointsAwarded: 10, pointsApplied: 0 },
      { $set: { pointsApplied: 10 } },
    ]);
    assert.equal(changed.mock.calls[0].arguments[0]._id, marked[0].userId);
    assert.deepEqual(order, ["claim", "add"]);
    // The totals sent out are read after the points went in.
    const results = req.emitted.filter((e) => e.payload.type === "my-answer-graded");
    assert.equal(results[0].payload.points, 70);
  });

  it("still reveals the answer if adding points fails", async (t) => {
    t.mock.method(console, "error", () => {});
    const question = fakeDoc({ status: "closed", sessionId: objectId(), answer: "A" });
    stub(t, {
      question,
      marked: [{ _id: objectId(), userId: objectId(), isCorrect: true, pointsAwarded: 10, pointsApplied: 0 }],
    });
    t.mock.method(Answer, "updateOne", async () => {
      throw new Error("database hiccup");
    });
    const { req, res } = await call(revealQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 200);
    assert.equal(sentTo(req, "quiz-arena-players")[0].question.answer, "A");
  });

  it("doesn't resend results after the quiz has ended", async (t) => {
    const question = fakeDoc({ status: "closed", sessionId: objectId(), answer: "A" });
    stub(t, {
      question,
      sessionStatus: "Ended",
      marked: [{ _id: objectId(), userId: objectId(), isCorrect: true, pointsAwarded: 10 }],
    });
    const { req, res } = await call(revealQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 200);
    assert.equal(req.emitted.filter((e) => e.payload.type === "my-answer-graded").length, 0);
  });
});

describe("getSessionDetails", () => {
  it("gives players asked questions only, answers only once revealed, marks only once visible", async (t) => {
    const session = fakeDoc({ status: "Started", name: "Quiz" });
    const asked = fakeDoc({ status: "closed", sessionId: session._id, questionText: "1", answer: "A1", openedAt: minutesAgo(9) });
    const revealed = fakeDoc({ status: "revealed", sessionId: session._id, questionText: "2", answer: "A2", openedAt: minutesAgo(5) });
    const draft = fakeDoc({ status: "draft", sessionId: session._id, questionText: "3", answer: "A3", order: 3 });
    t.mock.method(Session, "findById", () => fakeQuery(session));
    t.mock.method(Question, "find", async () => [draft, revealed, asked]);
    const mine = [
      { _id: objectId(), questionId: asked._id, answerText: "x", isCorrect: true, pointsAwarded: 10 },
      { _id: objectId(), questionId: revealed._id, answerText: "y", isCorrect: false, pointsAwarded: 0 },
    ];
    const answerQuery = t.mock.method(Answer, "find", async () => mine);

    const { res } = await call(getSessionDetails, {
      params: { id: String(session._id) },
      mongoUser: player,
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.session.totalQuestions, 3);
    assert.deepEqual(res.body.questions.map((q) => q.questionText), ["1", "2"]);
    assert.equal("answer" in res.body.questions[0], false);
    assert.equal(res.body.questions[1].answer, "A2");
    assert.equal(answerQuery.mock.calls[0].arguments[0].userId, player._id);
    assert.deepEqual(res.body.myAnswers.map((a) => a.isCorrect), [null, false]);
    assert.equal(res.body.answers, undefined);
  });

  it("gives staff every question with its answer, and every answer", async (t) => {
    const session = fakeDoc({ status: "Created" });
    const draft = fakeDoc({ status: "draft", sessionId: session._id, answer: "A", order: 1 });
    t.mock.method(Session, "findById", () => fakeQuery(session));
    t.mock.method(Question, "find", async () => [draft]);
    t.mock.method(Answer, "find", () => fakeQuery([]));

    const { res } = await call(getSessionDetails, { params: { id: String(session._id) } });

    assert.equal(res.body.questions[0].answer, "A");
    assert.deepEqual(res.body.answers, []);
  });
});

describe("getSessionLeaderboard", () => {
  const stub = (t, { sessionStatus = "Started" } = {}) => {
    const session = fakeDoc({ status: sessionStatus });
    const closed = fakeDoc({ status: "closed" });
    const revealed = fakeDoc({ status: "revealed" });
    const draft = fakeDoc({ status: "draft" });
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "find", async () => [closed, revealed, draft]);
    const userId = objectId();
    const aggregate = t.mock.method(Answer, "aggregate", async () => [
      { _id: userId, points: 10, correct: 1, answered: 2, time: 12 },
    ]);
    t.mock.method(User, "find", async () => [{ _id: userId, name: "Anita", photoURL: "" }]);
    return { session, closed, revealed, aggregate, userId };
  };

  it("only counts marks players can already see", async (t) => {
    const { session, revealed, aggregate, userId } = stub(t);
    const { res } = await call(getSessionLeaderboard, {
      params: { id: String(session._id) },
      mongoUser: player,
    });

    assert.equal(res.statusCode, 200);
    const match = aggregate.mock.calls[0].arguments[0][0].$match;
    assert.deepEqual(match.questionId.$in, [revealed._id]);
    assert.equal(res.body.countedQuestions, 1);
    assert.equal(res.body.askedQuestions, 2);
    assert.deepEqual(res.body.rows, [
      { userId: String(userId), name: "Anita", photoURL: "", points: 10, correct: 1, answered: 2, time: 12, rank: 1 },
    ]);
  });

  it("counts every asked question for staff", async (t) => {
    const { session, closed, revealed, aggregate } = stub(t);
    await call(getSessionLeaderboard, { params: { id: String(session._id) } });
    const match = aggregate.mock.calls[0].arguments[0][0].$match;
    assert.deepEqual(match.questionId.$in, [closed._id, revealed._id]);
  });

  it("counts every asked question once the quiz has ended", async (t) => {
    const { session, aggregate } = stub(t, { sessionStatus: "Ended" });
    await call(getSessionLeaderboard, { params: { id: String(session._id) }, mongoUser: player });
    assert.equal(aggregate.mock.calls[0].arguments[0][0].$match.questionId.$in.length, 2);
  });
});
