const { describe, it, before } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes } = require("./support");

// Replace the Redis module before the controller loads it, so no real
// connection is opened. Each test sets the client's state.
const redisClient = {};
const redisPath = require.resolve("../src/Config/redis");
require.cache[redisPath] = {
  id: redisPath,
  filename: redisPath,
  loaded: true,
  exports: { client: redisClient, connectRedis: async () => {} },
};
const { getAllNews } = require("../src/Controllers/news_controller");

const articles = { status: "success", results: [{ title: "Kolkata news", description: "What happened today." }] };

describe("getAllNews", () => {
  before(() => {
    // A queued Redis command that never settles, as while reconnecting.
    redisClient.get = () => new Promise(() => {});
    redisClient.set = () => new Promise(() => {});
  });

  it("goes straight to the news API while Redis is reconnecting", async (t) => {
    Object.assign(redisClient, { isOpen: true, isReady: false });
    const get = t.mock.method(redisClient, "get");
    t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => articles }));

    const res = mockRes();
    await getAllNews(mockReq(), res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, articles);
    assert.equal(get.mock.callCount(), 0);
  });

  it("serves the cached copy when Redis is ready", async (t) => {
    Object.assign(redisClient, { isOpen: true, isReady: true });
    t.mock.method(redisClient, "get", async () => JSON.stringify(articles));
    const fetch = t.mock.method(globalThis, "fetch", async () => {
      throw new Error("must not be called");
    });

    const res = mockRes();
    await getAllNews(mockReq(), res);

    assert.deepEqual(res.body, articles);
    assert.equal(fetch.mock.callCount(), 0);
  });
});

describe("cleanNews", () => {
  const { cleanNews } = require("../src/Controllers/news_controller");
  const story = (fields) => ({ title: "A story", description: "Some words.", category: ["top"], duplicate: false, ...fields });

  it("leaves out crime stories and the copies the service marks", () => {
    const kept = cleanNews([
      story({ title: "Book fair opens", category: ["education"] }),
      story({ title: "Robbery in the market", category: ["crime", "top"] }),
      story({ title: "Book fair opens in Kolkata", duplicate: true }),
    ]);
    assert.deepEqual(kept.map((a) => a.title), ["Book fair opens"]);
  });

  it("keeps one copy of a headline printed by several papers", () => {
    const kept = cleanNews([
      story({ title: "Three youths killed in road mishap in Bengal's Tamluk", source_name: "A" }),
      story({ title: "Three youths killed in road mishap in Bengal’s Tamluk", source_name: "B" }),
      story({ title: "Three youths killed in road mishap in Bengals Tamluk", source_name: "C" }),
    ]);
    assert.deepEqual(kept.map((a) => a.source_name), ["A"]);
  });

  it("keeps one story per picture", () => {
    const kept = cleanNews([
      story({ title: "First", image_url: "https://x/1.jpg" }),
      story({ title: "Second", image_url: "https://x/1.jpg" }),
      story({ title: "Third", image_url: null }),
      story({ title: "Fourth", image_url: null }),
    ]);
    assert.deepEqual(kept.map((a) => a.title), ["First", "Third", "Fourth"]);
  });

  it("fixes a doubled dateline", () => {
    const fixed = (description) => cleanNews([story({ description })])[0].description;
    assert.equal(
      fixed("Kolkata, Dec 7 (IKolkata, Dec 7 (IANS) Three youths were killed"),
      "Kolkata, Dec 7 (IANS) Three youths were killed"
    );
    assert.equal(fixed("Kolkata Dec 7 IKolkata Dec 7 Three youths were killed"), "Kolkata Dec 7 Three youths were killed");
    assert.equal(
      fixed("Digital Desk | Kolkata, Dec 7 (IKolkata, Dec 7 (IANS) Three youths"),
      "Digital Desk | Kolkata, Dec 7 (IANS) Three youths"
    );
    assert.equal(fixed("In India, Indian artists gathered."), "In India, Indian artists gathered.");
  });

  it("drops a description that only repeats the headline", () => {
    const [article] = cleanNews([story({ title: "ED raids 9 sites", description: "ED raids 9 sites" })]);
    assert.equal(article.description, "");
  });

  it("cleans the cached copy too", async (t) => {
    Object.assign(redisClient, { isOpen: true, isReady: true });
    const cached = { status: "success", results: [story({ title: "Fair" }), story({ title: "Fair" })] };
    t.mock.method(redisClient, "get", async () => JSON.stringify(cached));
    const res = mockRes();
    await getAllNews(mockReq(), res);
    assert.equal(res.body.results.length, 1);
  });
});

describe("getAllNews asking the service", () => {
  it("asks without filters if the service turns them down", async (t) => {
    Object.assign(redisClient, { isOpen: false, isReady: false });
    t.mock.method(console, "warn", () => {});
    const urls = [];
    t.mock.method(globalThis, "fetch", async (url) => {
      urls.push(url);
      return urls.length === 1
        ? { ok: false, status: 422, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => articles };
    });
    const res = mockRes();
    await getAllNews(mockReq(), res);
    assert.equal(res.statusCode, 200);
    assert.match(urls[0], /excludecategory=crime/);
    assert.doesNotMatch(urls[1], /excludecategory/);
  });
});
