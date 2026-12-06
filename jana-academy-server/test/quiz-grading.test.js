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
  openQuestion,
  revealQuestion,
  submitAnswer,
  gradeAnswer,
  gradeAnswers,
  resumeAutoCloses,
} = require("../src/Controllers/quiz_controller");

const quizMaster = fakeDoc({ role: "Quiz_Master" });
const player = fakeDoc({ role: "User", name: "Anita", email: "anita@example.test" });

async function call(handler, reqOptions) {
  const req = mockReq({ mongoUser: quizMaster, ...reqOptions });
  const res = mockRes();
  await handler(req, res);
  return { req, res };
}

const sentTo = (req, room) => req.emitted.filter((e) => e.room === room).map((e) => e.payload);
// Lets an awaited chain started by a timer finish.
const settle = async () => {
  for (let i = 0; i < 10; i += 1) await new Promise((resolve) => setImmediate(resolve));
};

const choiceQuestion = (fields = {}) =>
  fakeDoc({
    type: "choice",
    questionText: "Where was Netaji's INA based?",
    options: ["Rangoon", "Delhi", "Kabul"],
    correctOption: 0,
    answer: "Rangoon",
    points: 10,
    sessionId: objectId(),
    ...fields,
  });

describe("answer matching", () => {
  it("ignores case, spaces, punctuation and Bengali digits", () => {
    const same = ["Rangoon", " rangoon. ", "RAN-GOON!", "Ran goon"];
    assert.equal(new Set(same.map(rules.normalizeAnswer)).size, 1);
    assert.equal(rules.normalizeAnswer("১৯৪২"), rules.normalizeAnswer("1942"));
    assert.equal(rules.normalizeAnswer("রেঙ্গুন।"), rules.normalizeAnswer("রেঙ্গুন"));
  });

  it("keeps Bengali vowel signs, which change the word", () => {
    assert.notEqual(rules.normalizeAnswer("কাল"), rules.normalizeAnswer("কালি"));
  });

  it("matches the answer and the other accepted answers, typed questions only", () => {
    assert.deepEqual(rules.matchKeys({ answer: "Rangoon", acceptedAnswers: ["Yangon", "rangoon!"] }), [
      "rangoon",
      "yangon",
    ]);
    assert.deepEqual(rules.matchKeys({ type: "choice", answer: "Rangoon" }), []);
  });

  it("gives graders each answer's matching form", () => {
    assert.equal(rules.answerForStaff({ answerText: "Ran goon." }).normalizedText, "rangoon");
  });
});

describe("what players see of a choice question", () => {
  it("shows the options but not the correct one or the counts before the reveal", () => {
    const q = rules.questionForPlayers(choiceQuestion({ status: "open", choiceCounts: [4, 1, 0] }));
    assert.deepEqual(q.options, ["Rangoon", "Delhi", "Kabul"]);
    for (const hidden of ["answer", "correctOption", "choiceCounts", "acceptedAnswers", "matchKeys"]) {
      assert.equal(hidden in q, false, hidden);
    }
  });

  it("shows the correct option and how everyone picked at the reveal", () => {
    const q = rules.questionForPlayers(choiceQuestion({ status: "revealed", choiceCounts: [4, 1, 0] }));
    assert.equal(q.correctOption, 0);
    assert.deepEqual(q.choiceCounts, [4, 1, 0]);
    assert.equal(q.answer, "Rangoon");
  });

  it("never shows graders' accepted answers", () => {
    const q = rules.questionForPlayers(
      fakeDoc({ status: "revealed", answer: "Rangoon", acceptedAnswers: ["Yangon"], sessionId: objectId() })
    );
    assert.equal("acceptedAnswers" in q, false);
    assert.equal("matchKeys" in q, false);
  });
});

describe("creating questions", () => {
  const stub = (t) => {
    const session = fakeDoc({ isActive: true, status: "Created" });
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "findOne", () => fakeQuery(null));
    t.mock.method(Question, "countDocuments", async () => 1);
    const created = t.mock.method(Question, "create", async (fields) => fakeDoc(fields));
    return { session, created };
  };
  const create = (session, body) => call(createQuestion, { params: { sessionId: String(session._id) }, body });

  it("saves a choice question with the correct option's text as its answer", async (t) => {
    const { session, created } = stub(t);
    const { res } = await create(session, {
      questionText: "Where?",
      type: "choice",
      options: [" Rangoon ", "Delhi"],
      correctOption: 0,
      answer: "ignored",
    });
    assert.equal(res.statusCode, 201);
    const fields = created.mock.calls[0].arguments[0];
    assert.deepEqual(fields.options, ["Rangoon", "Delhi"]);
    assert.equal(fields.answer, "Rangoon");
    assert.equal(res.body.question.type, "choice");
  });

  for (const [why, body] of [
    ["one option", { options: ["Rangoon"], correctOption: 0 }],
    ["seven options", { options: ["a", "b", "c", "d", "e", "f", "g"], correctOption: 0 }],
    ["the same option twice", { options: ["Rangoon", "rangoon."], correctOption: 0 }],
    ["no correct option", { options: ["Rangoon", "Delhi"] }],
    ["a correct option that isn't there", { options: ["Rangoon", "Delhi"], correctOption: 2 }],
  ]) {
    it(`refuses a choice question with ${why}`, async (t) => {
      const { session, created } = stub(t);
      const { res } = await create(session, { questionText: "Where?", type: "choice", ...body });
      assert.equal(res.statusCode, 400);
      assert.equal(created.mock.callCount(), 0);
    });
  }

  it("keeps a typed question's other accepted answers, dropping blank ones", async (t) => {
    const { session, created } = stub(t);
    await create(session, { questionText: "Where?", answer: "Rangoon", acceptedAnswers: ["Yangon", " "] });
    const fields = created.mock.calls[0].arguments[0];
    assert.equal(fields.type, "text");
    assert.deepEqual(fields.acceptedAnswers, ["Yangon"]);
    assert.equal("options" in fields, false);
  });

  for (const timeLimit of [4, 601, 12.5, "30"]) {
    it(`refuses a time limit of ${JSON.stringify(timeLimit)}`, async (t) => {
      const { session, created } = stub(t);
      const { res } = await create(session, { questionText: "Where?", timeLimit });
      assert.equal(res.statusCode, 400);
      assert.equal(created.mock.callCount(), 0);
    });
  }
});

describe("editing a question players have seen", () => {
  const stub = (t, question, answers = []) => {
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Question, "countDocuments", async () => 1);
    t.mock.method(Session, "findById", async () => ({ status: "Started" }));
    const saved = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
    t.mock.method(Answer, "find", async () => answers);
    const marked = t.mock.method(Answer, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...answers.find((a) => a._id === filter._id), ...change.$set })
    );
    return { saved, marked };
  };
  const edit = (question, body) => call(updateQuestion, { params: { id: String(question._id) }, body });

  for (const [what, body] of [
    ["options", { options: ["Rangoon", "Mandalay", "Kabul"] }],
    ["type", { type: "text" }],
    ["time limit", { timeLimit: 30 }],
  ]) {
    it(`won't change its ${what}`, async (t) => {
      const question = choiceQuestion({ status: "closed" });
      const { saved } = stub(t, question);
      const { res } = await edit(question, body);
      assert.equal(res.statusCode, 409);
      assert.equal(saved.mock.callCount(), 0);
    });
  }

  it("re-marks the picks when the correct option is corrected", async (t) => {
    const question = choiceQuestion({ status: "closed" });
    const userId = objectId();
    const answers = [
      fakeDoc({ userId, choice: 0, isCorrect: true, pointsAwarded: 10, pointsApplied: 0 }),
      fakeDoc({ userId, choice: 1, isCorrect: false, pointsAwarded: 0, pointsApplied: 0 }),
    ];
    const { marked } = stub(t, question, answers);

    const { req, res } = await edit(question, { correctOption: 1 });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.question.answer, "Delhi");
    assert.deepEqual(
      marked.mock.calls.map((c) => c.arguments[1].$set),
      [
        { isCorrect: false, pointsAwarded: 0, pointsApplied: 0 },
        { isCorrect: true, pointsAwarded: 10, pointsApplied: 0 },
      ]
    );
    // Hidden until the reveal: graders hear, the players don't yet.
    assert.equal(sentTo(req, "quiz-arena-staff").filter((e) => e.type === "answer-graded").length, 2);
    assert.equal(req.emitted.filter((e) => e.payload.type === "my-answer-graded").length, 0);
  });
});

describe("timed questions", () => {
  it("opens with a closing time and closes itself when time is up", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1_000_000 });
    const session = fakeDoc({ isActive: true, status: "Started" });
    const question = fakeDoc({ status: "draft", sessionId: session._id, questionText: "Q", timeLimit: 30 });
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "exists", async () => null);
    t.mock.method(Question, "countDocuments", async () => 1);
    t.mock.method(Session, "updateOne", async () => ({}));
    const updates = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );

    const { req, res } = await call(openQuestion, { params: { id: String(question._id) } });
    assert.equal(res.statusCode, 200);
    const opened = updates.mock.calls[0].arguments[1].$set;
    assert.equal(opened.closesAt.getTime(), 1_000_000 + 30_000);
    assert.equal(sentTo(req, "quiz-arena-players")[0].question.closesAt.getTime(), 1_030_000);

    // Not yet: the grace period for slow connections hasn't passed.
    t.mock.timers.tick(31_000);
    await settle();
    assert.equal(updates.mock.callCount(), 1);

    t.mock.timers.tick(1_000);
    await settle();
    assert.equal(updates.mock.callCount(), 2);
    assert.deepEqual(updates.mock.calls[1].arguments[0], { _id: String(question._id), status: "open" });
    assert.equal(updates.mock.calls[1].arguments[1].$set.status, "closed");
    const closedForPlayers = sentTo(req, "quiz-arena-players").at(-1);
    assert.equal(closedForPlayers.question.status, "closed");
  });

  it("picks the timers up again after a restart, closing overdue questions at once", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 5_000_000 });
    const overdue = fakeDoc({ status: "open", sessionId: objectId(), closesAt: new Date(4_000_000) });
    const found = t.mock.method(Question, "find", async () => [overdue]);
    t.mock.method(Question, "countDocuments", async () => 1);
    const updates = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...overdue, ...change.$set })
    );
    const req = mockReq({});

    assert.equal(await resumeAutoCloses(req.app), 1);
    assert.deepEqual(found.mock.calls[0].arguments[0], { status: "open", closesAt: { $ne: null } });
    t.mock.timers.tick(0);
    await settle();
    assert.equal(updates.mock.calls[0].arguments[1].$set.status, "closed");
  });
});

describe("sending answers", () => {
  const stub = (t, question) => {
    const session = fakeDoc({ isActive: true, status: "Started" });
    t.mock.method(Question, "findById", async () => ({ ...question, sessionId: session._id }));
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Answer, "findOne", async () => null);
    return t.mock.method(Answer, "create", async (fields) => fakeDoc(fields));
  };
  const send = (question, body) =>
    call(submitAnswer, { mongoUser: player, body: { questionId: String(question._id), ...body } });

  it("marks a pick at once but keeps the mark from the player", async (t) => {
    const question = choiceQuestion({ status: "open", openedAt: new Date() });
    const created = stub(t, question);

    const { req, res } = await send(question, { choice: 0 });

    assert.equal(res.statusCode, 201);
    const fields = created.mock.calls[0].arguments[0];
    assert.equal(fields.answerText, "Rangoon");
    assert.equal(fields.choice, 0);
    assert.equal(fields.isCorrect, true);
    assert.equal(fields.pointsAwarded, 10);
    assert.equal(fields.pointsApplied, 0);
    assert.equal(res.body.answer.isCorrect, null);
    assert.equal(sentTo(req, "quiz-arena-staff")[0].answer.isCorrect, true);
  });

  for (const choice of [3, -1, 1.5, "0", undefined]) {
    it(`refuses the pick ${JSON.stringify(choice)}`, async (t) => {
      const question = choiceQuestion({ status: "open" });
      const created = stub(t, question);
      const { res } = await send(question, { choice });
      assert.equal(res.statusCode, 400);
      assert.equal(created.mock.callCount(), 0);
    });
  }

  it("still takes an answer inside the grace period", async (t) => {
    const question = fakeDoc({ status: "open", type: "text", closesAt: new Date(Date.now() - 1_000) });
    const created = stub(t, question);
    const { res } = await send(question, { answerText: "Rangoon" });
    assert.equal(res.statusCode, 201);
    assert.equal(created.mock.callCount(), 1);
  });

  it("refuses an answer once time is up, even before the question is closed", async (t) => {
    const question = fakeDoc({ status: "open", type: "text", closesAt: new Date(Date.now() - 3_000) });
    const created = stub(t, question);
    const { res } = await send(question, { answerText: "Rangoon" });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Time's up/);
    assert.equal(created.mock.callCount(), 0);
  });

  it("gives graders a typed answer's matching form", async (t) => {
    const question = fakeDoc({ status: "open", type: "text" });
    stub(t, question);
    const { req } = await send(question, { answerText: " Ran-goon. " });
    assert.equal(sentTo(req, "quiz-arena-staff")[0].answer.normalizedText, "rangoon");
  });
});

describe("marking", () => {
  it("leaves multiple-choice answers to the automatic marks", async (t) => {
    const question = choiceQuestion({ status: "closed" });
    const answer = fakeDoc({ questionId: question._id, userId: objectId(), isCorrect: false, pointsAwarded: 0 });
    t.mock.method(Answer, "findById", async () => answer);
    t.mock.method(Question, "findById", async () => question);
    const saved = t.mock.method(Answer, "findOneAndUpdate", async () => answer);
    const { res } = await call(gradeAnswer, {
      params: { id: String(answer._id) },
      body: { isCorrect: true, points: 10 },
    });
    assert.equal(res.statusCode, 409);
    assert.equal(saved.mock.callCount(), 0);
  });
});

describe("marking a group of answers", () => {
  const stub = (t, { question, answers, conflictIds = [], status = "closed" }) => {
    const reads = t.mock.method(Question, "findById", async () => ({ ...question, status }));
    t.mock.method(Session, "findById", async () => ({ status: "Started" }));
    const found = t.mock.method(Answer, "find", async () => answers);
    const saved = t.mock.method(Answer, "findOneAndUpdate", async (filter, change) =>
      conflictIds.includes(filter._id) ? null : fakeDoc({ ...answers.find((a) => a._id === filter._id), ...change.$set })
    );
    const added = t.mock.method(User, "findOneAndUpdate", async () => ({ points: 50 }));
    return { reads, found, saved, added };
  };
  const mark = (question, body) => call(gradeAnswers, { params: { id: String(question._id) }, body });
  const typed = () => fakeDoc({ type: "text", sessionId: objectId(), status: "closed" });
  const answerTo = (question, fields) =>
    fakeDoc({ questionId: question._id, userId: objectId(), isCorrect: null, pointsAwarded: 0, pointsApplied: 0, ...fields });

  it("marks every answer in the group, skipping those already marked so", async (t) => {
    const question = typed();
    const answers = [answerTo(question), answerTo(question), answerTo(question, { isCorrect: true, pointsAwarded: 10 })];
    const { found, saved, added } = stub(t, { question, answers });

    const { req, res } = await mark(question, {
      answerIds: answers.map((a) => String(a._id)),
      isCorrect: true,
      points: 10,
    });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(found.mock.calls[0].arguments[0], {
      _id: { $in: answers.map((a) => String(a._id)) },
      questionId: question._id,
    });
    assert.equal(saved.mock.callCount(), 2);
    assert.equal(res.body.answers.length, 3);
    assert.equal(res.body.skipped, 0);
    // Before the reveal the points wait and the players hear nothing.
    assert.equal(added.mock.callCount(), 0);
    assert.equal(sentTo(req, "quiz-arena-staff").length, 2);
    assert.equal(req.emitted.filter((e) => e.payload.type === "my-answer-graded").length, 0);
  });

  it("counts answers that changed meanwhile, or aren't this question's, as skipped", async (t) => {
    const question = typed();
    const answers = [answerTo(question), answerTo(question)];
    stub(t, { question, answers, conflictIds: [answers[1]._id] });
    const { res } = await mark(question, {
      answerIds: [...answers.map((a) => String(a._id)), String(objectId())],
      isCorrect: false,
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.answers.length, 1);
    assert.equal(res.body.skipped, 2);
  });

  it("adds the points at once after the reveal, reading the question again after the answers", async (t) => {
    const question = typed();
    const answers = [answerTo(question)];
    const { reads, added } = stub(t, { question, answers, status: "revealed" });
    const { req } = await mark(question, { answerIds: [String(answers[0]._id)], isCorrect: true, points: 10 });
    assert.equal(reads.mock.callCount(), 2);
    assert.equal(added.mock.calls[0].arguments[1][0].$set.points.$max[1].$add[1], 10);
    assert.equal(req.emitted.find((e) => e.payload.type === "my-answer-graded").payload.points, 50);
  });

  for (const [why, answerIds] of [
    ["no answers", []],
    ["a bad id", ["nope"]],
    ["not a list", "abc"],
  ]) {
    it(`refuses ${why}`, async (t) => {
      const question = typed();
      const { saved } = stub(t, { question, answers: [] });
      const { res } = await mark(question, { answerIds, isCorrect: false });
      assert.equal(res.statusCode, 400);
      assert.equal(saved.mock.callCount(), 0);
    });
  }

  it("leaves multiple-choice answers to the automatic marks", async (t) => {
    const question = choiceQuestion({ status: "closed" });
    const { saved } = stub(t, { question, answers: [] });
    const { res } = await mark(question, { answerIds: [String(objectId())], isCorrect: true, points: 10 });
    assert.equal(res.statusCode, 409);
    assert.equal(saved.mock.callCount(), 0);
  });
});

describe("revealing a choice question", () => {
  it("saves how many players picked each option", async (t) => {
    const question = choiceQuestion({ status: "closed" });
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Question, "countDocuments", async () => 1);
    t.mock.method(Session, "findById", async () => ({ status: "Started" }));
    const counted = t.mock.method(Answer, "aggregate", async () => [
      { _id: 0, count: 4 },
      { _id: 2, count: 1 },
    ]);
    const update = t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
    t.mock.method(Answer, "find", async () => []);

    const { req, res } = await call(revealQuestion, { params: { id: String(question._id) } });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(counted.mock.calls[0].arguments[0][0], { $match: { questionId: question._id } });
    assert.deepEqual(update.mock.calls[0].arguments[1].$set.choiceCounts, [4, 0, 1]);
    const [forPlayers] = sentTo(req, "quiz-arena-players");
    assert.deepEqual(forPlayers.question.choiceCounts, [4, 0, 1]);
    assert.equal(forPlayers.question.correctOption, 0);
  });
});
