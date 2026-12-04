const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery, objectId } = require("./support");
const YearlyQuiz = require("../src/Schema/yearlyQuizSchema");
const JAQPL = require("../src/Schema/jaqplSchema");
const {
  getYearlyResults,
  getJaqplResults,
  createYearlyResult,
  updateYearlyResult,
  createJaqplResult,
} = require("../src/Controllers/results_controller");

const admin = fakeDoc({ role: "Admin" });
const podium = { year: "2026", first: " Ankit ", second: "Susnata", third: "Swagatam" };

async function call(handler, { body, params = {} }) {
  const res = mockRes();
  await handler(mockReq({ body, params, mongoUser: admin }), res);
  return res;
}

describe("createYearlyResult", () => {
  it("stores a numeric year and trimmed names", async (t) => {
    t.mock.method(YearlyQuiz, "exists", async () => null);
    const create = t.mock.method(YearlyQuiz, "create", async (fields) => fakeDoc(fields));

    const res = await call(createYearlyResult, { body: podium });

    assert.equal(res.statusCode, 201);
    const stored = create.mock.calls[0].arguments[0];
    assert.equal(stored.year, 2026);
    assert.equal(stored.first, "Ankit");
    assert.equal(stored.uploadedBy, admin._id);
  });

  it("answers 400, not 500, for a request without a body", async (t) => {
    const create = t.mock.method(YearlyQuiz, "create", async () => {
      throw new Error("must not be called");
    });
    const res = await call(createYearlyResult, { body: undefined });
    assert.equal(res.statusCode, 400);
    assert.equal(create.mock.callCount(), 0);
  });

  for (const year of ["20x4", "2024.5", 1999, 2101, { $gt: 0 }, ""]) {
    it(`rejects the year ${JSON.stringify(year)}`, async (t) => {
      const exists = t.mock.method(YearlyQuiz, "exists", async () => null);
      const res = await call(createYearlyResult, { body: { ...podium, year } });
      assert.equal(res.statusCode, 400);
      assert.equal(exists.mock.callCount(), 0);
    });
  }

  it("rejects names that are not text, empty or too long", async (t) => {
    t.mock.method(YearlyQuiz, "exists", async () => null);
    for (const first of [{ $ne: null }, "   ", "x".repeat(201)]) {
      const res = await call(createYearlyResult, { body: { ...podium, first } });
      assert.equal(res.statusCode, 400, JSON.stringify(first).slice(0, 30));
    }
  });

  it("refuses a year that already has a result", async (t) => {
    t.mock.method(YearlyQuiz, "exists", async () => ({ _id: objectId() }));
    const res = await call(createYearlyResult, { body: podium });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /2026 already exists/);
  });

  it("turns a lost race on the unique year into a 400", async (t) => {
    t.mock.method(YearlyQuiz, "exists", async () => null);
    t.mock.method(YearlyQuiz, "create", async () => {
      throw Object.assign(new Error("duplicate key"), { code: 11000 });
    });
    const res = await call(createYearlyResult, { body: podium });
    assert.equal(res.statusCode, 400);
  });
});

describe("updateYearlyResult", () => {
  it("changes only the fields sent", async (t) => {
    const record = fakeDoc({ year: 2025, first: "A", second: "B", third: "C" });
    t.mock.method(YearlyQuiz, "findById", async () => record);
    const res = await call(updateYearlyResult, {
      params: { id: String(record._id) },
      body: { second: " New second " },
    });
    assert.equal(res.statusCode, 200);
    assert.deepEqual([record.year, record.first, record.second], [2025, "A", "New second"]);
    assert.equal(record.saved, 1);
  });

  it("does not let a name be emptied", async (t) => {
    const record = fakeDoc({ year: 2025, first: "A", second: "B", third: "C" });
    t.mock.method(YearlyQuiz, "findById", async () => record);
    const res = await call(updateYearlyResult, { params: { id: String(record._id) }, body: { first: "" } });
    assert.equal(res.statusCode, 400);
    assert.equal(record.saved, 0);
  });

  it("refuses to move a result onto a year that is taken", async (t) => {
    const record = fakeDoc({ year: 2025, first: "A", second: "B", third: "C" });
    t.mock.method(YearlyQuiz, "findById", async () => record);
    t.mock.method(YearlyQuiz, "exists", async () => ({ _id: objectId() }));
    const res = await call(updateYearlyResult, { params: { id: String(record._id) }, body: { year: 2024 } });
    assert.equal(res.statusCode, 400);
    assert.equal(record.year, 2025);
  });
});

describe("createJaqplResult", () => {
  it("validates the JAQPL fields", async (t) => {
    t.mock.method(JAQPL, "exists", async () => null);
    const create = t.mock.method(JAQPL, "create", async (fields) => fakeDoc(fields));

    const missing = await call(createJaqplResult, { body: { year: 2026, champion: "Bongaon" } });
    assert.equal(missing.statusCode, 400);
    assert.match(missing.body.message, /Runner-up/);

    const ok = await call(createJaqplResult, {
      body: { year: 2026, champion: "Bongaon", runner_up: "Night Dementors" },
    });
    assert.equal(ok.statusCode, 201);
    assert.equal(create.mock.calls[0].arguments[0].runner_up, "Night Dementors");
  });
});

describe("the public results lists", () => {
  for (const [name, list, Model] of [
    ["yearly", getYearlyResults, YearlyQuiz],
    ["JAQPL", getJaqplResults, JAQPL],
  ]) {
    it(`leave out who uploaded each ${name} result`, async (t) => {
      const query = fakeQuery([]);
      t.mock.method(Model, "find", () => query);
      const res = mockRes();
      await list(mockReq(), res);

      assert.equal(res.statusCode, 200);
      const select = query.calls.find(([method]) => method === "select");
      assert.ok(select && /-uploadedBy\b/.test(select[1]), "must leave uploadedBy out");
      assert.deepEqual(
        query.calls.find(([method]) => method === "sort"),
        ["sort", { year: 1 }]
      );
    });
  }
});
