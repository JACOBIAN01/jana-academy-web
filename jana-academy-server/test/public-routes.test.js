const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

// The news controller loads the Redis client; replace it so loading the
// routes opens no connection.
const redisPath = require.resolve("../src/Config/redis");
require.cache[redisPath] = {
  id: redisPath,
  filename: redisPath,
  loaded: true,
  exports: { client: { isReady: false }, connectRedis: async () => {} },
};
const router = require("../src/Routes/routes");
const { verifyFirebaseToken, identifyUser } = require("../src/Middleware/auth");

/** The middleware and handler functions registered for one method and path. */
function handlersFor(method, path) {
  const layer = router.stack.find(
    (entry) => entry.route && entry.route.path === path && entry.route.methods[method]
  );
  assert.ok(layer, `${method.toUpperCase()} ${path} is not registered`);
  return layer.route.stack.filter((entry) => entry.method === method).map((entry) => entry.handle);
}

const PUBLIC_READS = ["/gallery", "/special", "/upcoming", "/results/yearly", "/results/jaqpl"];

describe("public pages", () => {
  for (const path of PUBLIC_READS) {
    it(`GET ${path} needs no sign-in`, () => {
      assert.ok(!handlersFor("get", path).includes(verifyFirebaseToken));
    });
  }

  for (const path of ["/special", "/upcoming"]) {
    it(`GET ${path} checks for an admin, to tell them who edited it`, () => {
      assert.ok(handlersFor("get", path).includes(identifyUser));
    });
  }

  const WRITES = [
    ["post", "/gallery"],
    ["put", "/gallery/:id"],
    ["delete", "/gallery/:id"],
    ["post", "/special"],
    ["delete", "/special"],
    ["post", "/upcoming"],
    ["delete", "/upcoming"],
    ["post", "/results/yearly"],
    ["patch", "/results/yearly/:id"],
    ["delete", "/results/yearly/:id"],
    ["post", "/results/jaqpl"],
    ["patch", "/results/jaqpl/:id"],
    ["delete", "/results/jaqpl/:id"],
  ];
  for (const [method, path] of WRITES) {
    it(`${method.toUpperCase()} ${path} still needs a signed-in admin`, () => {
      const handlers = handlersFor(method, path);
      assert.equal(handlers[0], verifyFirebaseToken);
      assert.ok(handlers.length >= 3, "expected a role check before the handler");
    });
  }

  it("keeps the live question and feedback behind sign-in", () => {
    assert.equal(handlersFor("get", "/question/active")[0], verifyFirebaseToken);
    assert.equal(handlersFor("post", "/question/answers")[0], verifyFirebaseToken);
    assert.equal(handlersFor("post", "/feedback")[0], verifyFirebaseToken);
  });
});
