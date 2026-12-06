const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery, objectId } = require("./support");
const Session = require("../src/Schema/sessionSchema");
const Question = require("../src/Schema/questionSchema");
const rules = require("../src/Utils/quizRules");
const { createQuestion, updateQuestion, getQuestionImage } = require("../src/Controllers/quiz_controller");

const quizMaster = fakeDoc({ role: "Quiz_Master" });
// A 1×1 PNG.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

async function call(handler, reqOptions) {
  const req = mockReq({ mongoUser: quizMaster, ...reqOptions });
  const res = mockRes();
  await handler(req, res);
  return { req, res };
}

describe("adding a question with a picture", () => {
  const stub = (t) => {
    const session = fakeDoc({ isActive: true, status: "Created" });
    t.mock.method(Session, "findById", async () => session);
    t.mock.method(Question, "findOne", () => fakeQuery(null));
    t.mock.method(Question, "countDocuments", async () => 1);
    const created = t.mock.method(Question, "create", async (fields) => fakeDoc(fields));
    return { session, created };
  };

  it("saves the picture under a new key and sends only its address", async (t) => {
    const { session, created } = stub(t);
    const { req, res } = await call(createQuestion, {
      params: { sessionId: String(session._id) },
      body: { questionText: "Who is this?", image: PNG, imageAlt: "A portrait" },
    });

    assert.equal(res.statusCode, 201);
    const fields = created.mock.calls[0].arguments[0];
    assert.equal(fields.imageUrl, PNG);
    assert.match(fields.imageKey, /^[0-9a-f]{24}$/);
    assert.equal(fields.imageAlt, "A portrait");
    assert.equal("image" in fields, false);
    const { question } = res.body;
    assert.equal(question.image, `/api/v1/questions/${question._id}/image?k=${fields.imageKey}`);
    assert.equal(question.imageAlt, "A portrait");
    assert.equal(JSON.stringify(res.body).includes("base64"), false);
    assert.equal(JSON.stringify(req.emitted).includes("base64"), false);
  });

  for (const [why, image] of [
    ["an SVG, which can carry script", "data:image/svg+xml;base64,PHN2Zy8+"],
    ["something that isn't a picture", "not a picture"],
  ]) {
    it(`refuses ${why}`, async (t) => {
      const { session, created } = stub(t);
      const { res } = await call(createQuestion, {
        params: { sessionId: String(session._id) },
        body: { questionText: "Who is this?", image },
      });
      assert.equal(res.statusCode, 400);
      assert.equal(created.mock.callCount(), 0);
    });
  }
});

describe("changing a question's picture", () => {
  const stub = (t, question) => {
    t.mock.method(Question, "findById", async () => question);
    t.mock.method(Question, "countDocuments", async () => 1);
    return t.mock.method(Question, "findOneAndUpdate", async (filter, change) =>
      fakeDoc({ ...question, ...change.$set })
    );
  };
  const edit = (question, body) => call(updateQuestion, { params: { id: String(question._id) }, body });

  it("removes a draft's picture, its key and its description", async (t) => {
    const question = fakeDoc({ status: "draft", sessionId: objectId(), imageKey: "abc", imageAlt: "A map" });
    const saved = stub(t, question);
    const { res } = await edit(question, { image: null });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(saved.mock.calls[0].arguments[1].$unset, {
      options: "",
      correctOption: "",
      imageUrl: "",
      imageKey: "",
      imageAlt: "",
    });
  });

  it("gives a replaced picture a new key", async (t) => {
    const question = fakeDoc({ status: "draft", sessionId: objectId(), imageKey: "old" });
    const saved = stub(t, question);
    await edit(question, { image: PNG });
    const set = saved.mock.calls[0].arguments[1].$set;
    assert.equal(set.imageUrl, PNG);
    assert.notEqual(set.imageKey, "old");
  });

  it("won't change the picture once players have seen it", async (t) => {
    t.mock.method(Session, "findById", async () => ({ status: "Started" }));
    const question = fakeDoc({ status: "closed", sessionId: objectId(), imageKey: "abc" });
    const saved = stub(t, question);
    const { res } = await edit(question, { image: null });
    assert.equal(res.statusCode, 409);
    assert.equal(saved.mock.callCount(), 0);
  });

  it("still lets the description be improved after it's asked", async (t) => {
    t.mock.method(Session, "findById", async () => ({ status: "Started" }));
    const question = fakeDoc({ status: "closed", sessionId: objectId(), imageKey: "abc" });
    const saved = stub(t, question);
    const { res } = await edit(question, { imageAlt: "A map of Bengal" });
    assert.equal(res.statusCode, 200);
    assert.equal(saved.mock.calls[0].arguments[1].$set.imageAlt, "A map of Bengal");
  });
});

describe("loading a picture", () => {
  const load = (t, question, k) => {
    const found = t.mock.method(Question, "findById", () => fakeQuery(question));
    return call(getQuestionImage, { params: { id: String(question?._id ?? objectId()) }, query: { k } }).then(
      (result) => ({ ...result, found })
    );
  };

  it("sends the picture, cached for good, to someone with its key", async (t) => {
    const question = fakeDoc({ imageUrl: PNG, imageKey: "k1" });
    const { res, found } = await load(t, question, "k1");
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-type"], "image/png");
    assert.match(res.headers["cache-control"], /immutable/);
    assert.ok(Buffer.isBuffer(res.body));
    assert.deepEqual(found.mock.calls.length, 1);
  });

  for (const [why, k] of [
    ["the wrong key", "k2"],
    ["no key", undefined],
  ]) {
    it(`refuses ${why}`, async (t) => {
      const { res } = await load(t, fakeDoc({ imageUrl: PNG, imageKey: "k1" }), k);
      assert.equal(res.statusCode, 404);
    });
  }
});

describe("what players see of a picture", () => {
  it("gets its address once the question is asked, and never the picture's data", () => {
    const q = rules.questionForPlayers(
      fakeDoc({ status: "open", sessionId: objectId(), imageKey: "k1", imageAlt: "A map", imageUrl: PNG })
    );
    assert.equal(q.image, `/api/v1/questions/${q._id}/image?k=k1`);
    assert.equal(q.imageAlt, "A map");
    assert.equal(JSON.stringify(q).includes("base64"), false);
  });

  it("has no picture when there is none", () => {
    const q = rules.questionForStaff(fakeDoc({ status: "draft", sessionId: objectId() }));
    assert.equal(q.image, null);
    assert.equal(q.imageAlt, "");
  });
});
