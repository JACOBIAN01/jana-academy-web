const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeQuery } = require("./support");
const Visit = require("../src/Schema/visitSchema");
const Vital = require("../src/Schema/vitalSchema");
const {
  recordHit,
  recordVital,
  getAnalyticsStats,
} = require("../src/Controllers/analytics_controller");

const hit = { visitorId: "visitor_1", path: "/gallery", deviceType: "Mobile", browser: "Firefox" };

describe("recordHit", () => {
  it("stores the time zone and no made-up country", async (t) => {
    const create = t.mock.method(Visit, "create", async () => ({}));
    const res = mockRes();
    await recordHit(mockReq({ body: { ...hit, timeZone: "Asia/Kolkata", country: "India" } }), res);

    assert.equal(res.statusCode, 201);
    const stored = create.mock.calls[0].arguments[0];
    assert.equal(stored.timeZone, "Asia/Kolkata");
    assert.equal("country" in stored, false);
  });

  it("drops a time zone that is not an IANA name", async (t) => {
    const create = t.mock.method(Visit, "create", async () => ({}));
    await recordHit(mockReq({ body: { ...hit, timeZone: "<script>" } }), mockRes());
    assert.equal(create.mock.calls[0].arguments[0].timeZone, undefined);
  });
});

describe("recordVital", () => {
  it("accepts INP and rejects unknown metrics", async (t) => {
    t.mock.method(Vital, "create", async () => ({}));
    const ok = mockRes();
    await recordVital(mockReq({ body: { metric: "INP", value: 120, rating: "Good" } }), ok);
    assert.equal(ok.statusCode, 201);

    const bad = mockRes();
    await recordVital(mockReq({ body: { metric: "XYZ", value: 1, rating: "Good" } }), bad);
    assert.equal(bad.statusCode, 400);
  });
});

describe("getAnalyticsStats", () => {
  /** Stubs both Visit aggregations and the per-vital queries. */
  function stubData(t, { traffic, breakdowns, vitals = {} }) {
    t.mock.method(Visit, "aggregate", (pipeline) => ({
      allowDiskUse: async () =>
        pipeline.some((stage) => stage.$facet) ? [breakdowns] : traffic ? [traffic] : [],
    }));
    t.mock.method(Vital, "countDocuments", async (filter) => (vitals[filter.metric] || []).length);
    t.mock.method(Vital, "find", (filter) => {
      const query = fakeQuery(null);
      const sorted = [...(vitals[filter.metric] || [])].sort((a, b) => a - b);
      let skip = 0;
      query.skip = (n) => {
        skip = n;
        return query;
      };
      query.then = (resolve, reject) =>
        Promise.resolve([{ value: sorted[skip] }]).then(resolve, reject);
      return query;
    });
  }

  const emptyBreakdowns = { pages: [], referrers: [], timeZones: [], browsers: [], devices: [] };

  it("reports no data instead of placeholder figures", async (t) => {
    stubData(t, { traffic: null, breakdowns: emptyBreakdowns });
    const res = mockRes();
    await getAnalyticsStats(mockReq({ query: { range: "24h" } }), res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.views, 0);
    assert.equal(res.body.bounceRate, null);
    assert.equal(res.body.avgSessionDuration, null);
    assert.deepEqual(res.body.pages, []);
    assert.deepEqual(res.body.timeZones, []);
    assert.ok(res.body.vitals.every((v) => v.value === null && v.rating === null));
    assert.equal(res.body.vitalsAssessment, "no-data");
  });

  it("derives rates, durations, shares and 75th-percentile vitals from the data", async (t) => {
    stubData(t, {
      traffic: { views: 10, visitors: 3, sessions: 4, bounces: 1, durationMs: 4 * 90_000 },
      breakdowns: { ...emptyBreakdowns, browsers: [{ _id: "Chrome", count: 7 }] },
      vitals: {
        LCP: [1.0, 1.5, 2.0, 3.0], // p75 = 2.0 → Good
        INP: [50, 100, 150, 600], // p75 = 150 → Good
        CLS: [0.01, 0.02, 0.3, 0.4], // p75 = 0.3 → Poor
      },
    });
    const res = mockRes();
    await getAnalyticsStats(mockReq(), res);
    const body = res.body;

    assert.equal(body.range, "7d");
    assert.equal(body.bounceRate, 25);
    assert.equal(body.avgSessionDuration, "1m 30s");
    assert.deepEqual(body.browsers, [{ name: "Chrome", count: 7, percent: 70 }]);

    const vital = (metric) => body.vitals.find((v) => v.metric === metric);
    assert.deepEqual([vital("LCP").value, vital("LCP").rating], ["2.00s", "Good"]);
    assert.deepEqual([vital("INP").value, vital("INP").rating], ["150ms", "Good"]);
    assert.deepEqual([vital("CLS").value, vital("CLS").rating], ["0.300", "Poor"]);
    assert.equal(vital("FCP").value, null);
    assert.equal(body.vitals.some((v) => v.metric === "FID"), false);
    assert.equal(body.vitalsAssessment, "failed");
  });
});
