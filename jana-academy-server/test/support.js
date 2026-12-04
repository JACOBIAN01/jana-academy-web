// Test doubles for controller tests. No database: each test stubs the model
// methods it expects to be called, with node:test's `t.mock.method`.
const mongoose = require("mongoose");

// A query a test forgot to stub fails at once instead of waiting for a database.
mongoose.set("bufferCommands", false);

const objectId = () => new mongoose.Types.ObjectId();

/** A fake Express response that records what the controller sent. */
function mockRes() {
  const res = {
    statusCode: 200,
    body: undefined,
    headers: {},
    ended: false,
    redirectedTo: undefined,
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  res.send = (body) => {
    res.body = body;
    return res;
  };
  res.set = (name, value) => {
    res.headers[name.toLowerCase()] = value;
    return res;
  };
  res.type = (type) => res.set("Content-Type", type);
  res.end = () => {
    res.ended = true;
    return res;
  };
  res.redirect = (code, url) => {
    res.statusCode = code;
    res.redirectedTo = url;
    return res;
  };
  return res;
}

/**
 * A fake Express request. Socket.IO emits through `req.app.get("io")` are
 * recorded in `req.emitted` as `{ room, event, payload }`.
 */
function mockReq({ params = {}, body = {}, query = {}, headers = {}, mongoUser } = {}) {
  const emitted = [];
  const io = {
    to: (room) => ({
      emit: (event, payload) => emitted.push({ room, event, payload }),
    }),
  };
  return {
    params,
    body,
    query,
    headers,
    mongoUser,
    app: { get: (key) => (key === "io" ? io : undefined) },
    emitted,
  };
}

/**
 * A fake Mongoose query: chainable like the real one (select, sort, ...) and
 * awaitable, resolving to `value`. Chained calls are recorded in `calls`.
 */
function fakeQuery(value) {
  const calls = [];
  const query = {
    calls,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
    catch: (onError) => Promise.resolve(value).catch(onError),
  };
  for (const method of ["select", "sort", "skip", "limit", "lean", "populate"]) {
    query[method] = (...args) => {
      calls.push([method, ...args]);
      return query;
    };
  }
  return query;
}

/** A fake document: plain fields plus save() and toObject(). */
function fakeDoc(fields) {
  const doc = {
    _id: objectId(),
    ...fields,
    saved: 0,
    async save() {
      doc.saved += 1;
      return doc;
    },
    async populate() {
      return doc;
    },
    toObject() {
      const plain = { ...doc };
      for (const key of ["saved", "save", "populate", "toObject"]) delete plain[key];
      return plain;
    },
  };
  return doc;
}

module.exports = { objectId, mockReq, mockRes, fakeQuery, fakeDoc };
