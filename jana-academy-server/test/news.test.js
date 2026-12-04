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

const articles = { status: "success", results: [{ title: "Kolkata news" }] };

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
