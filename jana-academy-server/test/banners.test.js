const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeQuery, fakeDoc, objectId } = require("./support");

// Token checks call Google; each test decides here what the check returns.
let verifyToken;
const authUtilsPath = require.resolve("../src/Utils/authUtils");
require.cache[authUtilsPath] = {
  id: authUtilsPath,
  filename: authUtilsPath,
  loaded: true,
  exports: { verifyFirebaseIdToken: (token) => verifyToken(token) },
};

const User = require("../src/Schema/userSchema");
const Special = require("../src/Schema/specialSchema");
const { identifyUser } = require("../src/Middleware/auth");
const banners = require("../src/Controllers/banner_controller");

beforeEach(() => {
  verifyToken = async () => ({ sub: "firebase-uid" });
});

/** Runs identifyUser; resolves to the request once it calls next(). */
async function identify(headers) {
  const req = mockReq({ headers });
  const res = mockRes();
  let nextCalls = 0;
  await identifyUser(req, res, () => {
    nextCalls += 1;
  });
  assert.equal(nextCalls, 1, "identifyUser must always let the request through");
  assert.equal(res.body, undefined, "identifyUser must never answer the request itself");
  return req;
}

describe("identifyUser", () => {
  it("lets a visitor without a token through", async (t) => {
    const findOne = t.mock.method(User, "findOne", async () => {
      throw new Error("must not be called");
    });
    const req = await identify({});
    assert.equal(req.mongoUser, undefined);
    assert.equal(findOne.mock.callCount(), 0);
  });

  it("treats a bad or expired token as a visitor, not a 401", async () => {
    verifyToken = async () => {
      throw new Error("jwt expired");
    };
    const req = await identify({ authorization: "Bearer expired" });
    assert.equal(req.mongoUser, undefined);
  });

  it("loads the signed-in user", async (t) => {
    const admin = fakeDoc({ role: "Admin", status: "Active" });
    t.mock.method(User, "findOne", async () => admin);
    const req = await identify({ authorization: "Bearer good" });
    assert.equal(req.mongoUser, admin);
  });

  it("treats a banned user as a visitor", async (t) => {
    t.mock.method(User, "findOne", async () => fakeDoc({ role: "Admin", status: "Banned" }));
    const req = await identify({ authorization: "Bearer good" });
    assert.equal(req.mongoUser, undefined);
  });

  it("serves the request as a visitor's when the user lookup fails", async (t) => {
    t.mock.method(console, "warn", () => {});
    t.mock.method(User, "findOne", async () => {
      throw new Error("database down");
    });
    const req = await identify({ authorization: "Bearer good" });
    assert.equal(req.mongoUser, undefined);
  });
});

describe("getBanner", () => {
  /** Calls getBanner as `mongoUser`; returns the response and the query's chained calls. */
  async function getAs(t, mongoUser) {
    const query = fakeQuery(fakeDoc({ text: "Annual fest", updatedAt: new Date() }));
    t.mock.method(Special, "findOne", () => query);
    const res = mockRes();
    await banners.special.getBanner(mockReq({ mongoUser }), res);
    return { res, calls: query.calls };
  }

  const leavesOutEditor = (calls) => {
    assert.ok(!calls.some(([method]) => method === "populate"), "must not load the editor");
    const select = calls.find(([method]) => method === "select");
    assert.ok(select && /-updatedBy\b/.test(select[1]), "must leave the editor's id out");
  };

  it("leaves out who edited it for a visitor", async (t) => {
    const { res, calls } = await getAs(t, undefined);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.text, "Annual fest");
    leavesOutEditor(calls);
  });

  it("leaves out who edited it for a signed-in member", async (t) => {
    const { calls } = await getAs(t, fakeDoc({ role: "User" }));
    leavesOutEditor(calls);
  });

  for (const role of ["Admin", "Super_Admin"]) {
    it(`tells a signed-in ${role} who edited it`, async (t) => {
      const { calls } = await getAs(t, fakeDoc({ role }));
      assert.deepEqual(
        calls.find(([method]) => method === "populate"),
        ["populate", "updatedBy", "name"]
      );
      const select = calls.find(([method]) => method === "select");
      assert.ok(!/updatedBy/.test(select[1]));
    });
  }

  it("still sends null when there is no banner", async (t) => {
    t.mock.method(Special, "findOne", () => fakeQuery(null));
    const res = mockRes();
    await banners.special.getBanner(mockReq({ mongoUser: fakeDoc({ _id: objectId() }) }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, null);
  });
});

describe("banner show-until date", () => {
  const DAY = 24 * 60 * 60 * 1000;

  async function getAs(t, mongoUser, showUntil) {
    t.mock.method(Special, "findOne", () => fakeQuery(fakeDoc({ text: "Independence Day", showUntil, updatedAt: new Date() })));
    const res = mockRes();
    await banners.special.getBanner(mockReq({ mongoUser }), res);
    return res;
  }

  it("hides a banner from visitors once its last day is over", async (t) => {
    const res = await getAs(t, undefined, new Date(Date.now() - DAY));
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, null);
  });

  it("still shows it to admins, so they can replace it", async (t) => {
    const res = await getAs(t, fakeDoc({ role: "Admin" }), new Date(Date.now() - DAY));
    assert.equal(res.body.text, "Independence Day");
  });

  it("shows a banner whose last day hasn't passed, or that has none", async (t) => {
    assert.equal((await getAs(t, undefined, new Date(Date.now() + DAY))).body.text, "Independence Day");
    t.mock.restoreAll();
    assert.equal((await getAs(t, undefined, null)).body.text, "Independence Day");
  });

  it("reads the date as the end of that day in India", () => {
    assert.deepEqual(banners.readShowUntil("2026-12-06"), { value: new Date("2026-12-06T18:29:59.999Z") });
    assert.deepEqual(banners.readShowUntil(""), { value: null });
    assert.deepEqual(banners.readShowUntil(null), { value: null });
    assert.deepEqual(banners.readShowUntil(undefined), { value: undefined });
    for (const bad of ["2026-02-30", "06/12/2026", "1999-01-01", 20261206, "2026-13-01"]) {
      assert.ok(banners.readShowUntil(bad).error, `${bad} should be refused`);
    }
  });

  it("saves the date, and keeps it when an edit leaves it out", async (t) => {
    const banner = fakeDoc({ text: "Old", showUntil: new Date("2026-12-06T18:29:59.999Z") });
    banner.populate = async () => banner;
    t.mock.method(Special, "findOne", () => fakeQuery(banner));
    const admin = fakeDoc({ role: "Admin" });

    let res = mockRes();
    await banners.special.updateBanner(mockReq({ mongoUser: admin, body: { text: "New" } }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(banner.showUntil.toISOString(), "2026-12-06T18:29:59.999Z");

    res = mockRes();
    await banners.special.updateBanner(mockReq({ mongoUser: admin, body: { text: "New", showUntil: "2026-12-31" } }), res);
    assert.equal(banner.showUntil.toISOString(), "2026-12-31T18:29:59.999Z");

    res = mockRes();
    await banners.special.updateBanner(mockReq({ mongoUser: admin, body: { text: "New", showUntil: "" } }), res);
    assert.equal(banner.showUntil, null);

    res = mockRes();
    await banners.special.updateBanner(mockReq({ mongoUser: admin, body: { text: "New", showUntil: "soon" } }), res);
    assert.equal(res.statusCode, 400);
  });
});
