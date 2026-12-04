const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery } = require("./support");
const User = require("../src/Schema/userSchema");
const { updateUserRole, getAllUsers } = require("../src/Controllers/admin_controller");

function setup(t, { actorRole, target, superAdminCount = 1 }) {
  const actor = fakeDoc({ role: actorRole });
  const targetDoc = target === null ? null : fakeDoc(target);
  t.mock.method(User, "findById", async () => targetDoc);
  t.mock.method(User, "countDocuments", async () => superAdminCount);
  return { actor, targetDoc };
}

async function changeRole(actor, targetDoc, role) {
  const req = mockReq({
    params: { id: targetDoc ? String(targetDoc._id) : "507f1f77bcf86cd799439011" },
    body: { role },
    mongoUser: actor,
  });
  const res = mockRes();
  await updateUserRole(req, res);
  return res;
}

describe("updateUserRole", () => {
  it("answers 400, not 500, for a request without a body", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Super_Admin", target: { role: "User" } });
    const res = mockRes();
    await updateUserRole(
      mockReq({ params: { id: String(targetDoc._id) }, body: undefined, mongoUser: actor }),
      res
    );
    assert.equal(res.statusCode, 400);
  });

  it("returns only the directory fields of the updated user", async (t) => {
    const { actor, targetDoc } = setup(t, {
      actorRole: "Super_Admin",
      target: { role: "User", name: "Rina", email: "r@example.com", phoneNumber: "98300", dateOfBirth: "2008-01-01" },
    });
    const res = await changeRole(actor, targetDoc, "Quiz_Master");
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.user.role, "Quiz_Master");
    assert.equal(res.body.user.name, "Rina");
    assert.equal("phoneNumber" in res.body.user, false);
    assert.equal("dateOfBirth" in res.body.user, false);
  });

  it("rejects an unknown role", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Super_Admin", target: { role: "User" } });
    const res = await changeRole(actor, targetDoc, "Owner");
    assert.equal(res.statusCode, 400);
    assert.equal(targetDoc.saved, 0);
  });

  it("returns 404 for a missing user", async (t) => {
    const { actor } = setup(t, { actorRole: "Super_Admin", target: null });
    const res = await changeRole(actor, null, "User");
    assert.equal(res.statusCode, 404);
  });

  it("lets an Admin make a User a Quiz Master", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Admin", target: { role: "User" } });
    const res = await changeRole(actor, targetDoc, "Quiz_Master");
    assert.equal(res.statusCode, 200);
    assert.equal(targetDoc.role, "Quiz_Master");
    assert.equal(targetDoc.saved, 1);
  });

  it("stops an Admin from changing another Admin", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Admin", target: { role: "Admin" } });
    const res = await changeRole(actor, targetDoc, "User");
    assert.equal(res.statusCode, 403);
    assert.equal(targetDoc.role, "Admin");
    assert.equal(targetDoc.saved, 0);
  });

  it("stops an Admin from changing a Super Admin", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Admin", target: { role: "Super_Admin" } });
    const res = await changeRole(actor, targetDoc, "User");
    assert.equal(res.statusCode, 403);
    assert.equal(targetDoc.saved, 0);
  });

  for (const role of ["Admin", "Super_Admin"]) {
    it(`stops an Admin from granting ${role}`, async (t) => {
      const { actor, targetDoc } = setup(t, { actorRole: "Admin", target: { role: "User" } });
      const res = await changeRole(actor, targetDoc, role);
      assert.equal(res.statusCode, 403);
      assert.equal(targetDoc.role, "User");
    });
  }

  it("lets a Super Admin grant Admin", async (t) => {
    const { actor, targetDoc } = setup(t, { actorRole: "Super_Admin", target: { role: "User" } });
    const res = await changeRole(actor, targetDoc, "Admin");
    assert.equal(res.statusCode, 200);
    assert.equal(targetDoc.role, "Admin");
  });

  it("keeps the last Super Admin from demoting themselves", async (t) => {
    const actor = fakeDoc({ role: "Super_Admin" });
    t.mock.method(User, "findById", async () => actor);
    t.mock.method(User, "countDocuments", async () => 1);
    const res = await changeRole(actor, actor, "Admin");
    assert.equal(res.statusCode, 400);
    assert.equal(actor.role, "Super_Admin");
    assert.equal(actor.saved, 0);
  });

  it("lets a Super Admin step down when another Super Admin exists", async (t) => {
    const actor = fakeDoc({ role: "Super_Admin" });
    t.mock.method(User, "findById", async () => actor);
    t.mock.method(User, "countDocuments", async () => 2);
    const res = await changeRole(actor, actor, "Admin");
    assert.equal(res.statusCode, 200);
    assert.equal(actor.role, "Admin");
  });
});

describe("getAllUsers", () => {
  function stubUsers(t, total, rows = []) {
    let filter;
    const query = fakeQuery(rows);
    t.mock.method(User, "countDocuments", async (f) => {
      filter = f;
      return total;
    });
    t.mock.method(User, "find", () => query);
    return { query, getFilter: () => filter };
  }

  it("rejects an unknown role filter", async (t) => {
    stubUsers(t, 0);
    const res = mockRes();
    await getAllUsers(mockReq({ query: { role: "Owner" } }), res);
    assert.equal(res.statusCode, 400);
  });

  it("searches name and email with the input escaped", async (t) => {
    const { getFilter } = stubUsers(t, 0);
    const res = mockRes();
    await getAllUsers(mockReq({ query: { search: "a.b(c" } }), res);
    assert.equal(res.statusCode, 200);
    const [byName, byEmail] = getFilter().$or;
    assert.ok(byName.name.test("xa.b(cx"));
    assert.ok(!byName.name.test("aXb(c"), "the dot must match only a dot");
    assert.ok(byEmail.email.flags.includes("i"));
  });

  it("returns one page and clamps a page past the end", async (t) => {
    const { query } = stubUsers(t, 30, [{ name: "A" }]);
    const res = mockRes();
    await getAllUsers(mockReq({ query: { page: "9", limit: "25" } }), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(
      { page: res.body.page, totalPages: res.body.totalPages, total: res.body.total },
      { page: 2, totalPages: 2, total: 30 }
    );
    assert.deepEqual(query.calls.find(([m]) => m === "skip"), ["skip", 25]);
    assert.deepEqual(query.calls.find(([m]) => m === "limit"), ["limit", 25]);
  });
});
