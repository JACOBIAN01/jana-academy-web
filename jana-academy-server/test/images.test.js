const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { mockReq, mockRes, fakeDoc, fakeQuery } = require("./support");
const { MAX_IMAGE_BYTES, readImage, sendStoredImage } = require("../src/Utils/images");
const Gallery = require("../src/Schema/gallerySchema");
const Special = require("../src/Schema/specialSchema");
const { getGalleryItems, updateGalleryItem } = require("../src/Controllers/gallery_controller");
const banners = require("../src/Controllers/banner_controller");

const PNG_BYTES = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const pngDataUrl = `data:image/png;base64,${PNG_BYTES.toString("base64")}`;

describe("readImage", () => {
  it("accepts a raster data URL and an http(s) link", () => {
    assert.equal(readImage(pngDataUrl).value, pngDataUrl);
    assert.equal(readImage(" https://example.com/a.jpg ").value, "https://example.com/a.jpg");
  });

  it("normalises the MIME type", () => {
    assert.equal(
      readImage(`data:IMAGE/PNG;base64,${PNG_BYTES.toString("base64")}`).value,
      pngDataUrl
    );
  });

  it("rejects SVG, other files, bad base64 and other link schemes", () => {
    const svg = `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`;
    for (const value of [
      svg,
      "data:text/html;base64,PGgxPg==",
      "data:image/png;base64,not*base64",
      "javascript:alert(1)",
      "ftp://example.com/a.png",
      42,
    ]) {
      assert.ok(readImage(value).error, `${String(value).slice(0, 30)} should be rejected`);
    }
  });

  it("enforces the size limit on the decoded bytes", () => {
    const justFits = Buffer.alloc(MAX_IMAGE_BYTES).toString("base64");
    const tooBig = Buffer.alloc(MAX_IMAGE_BYTES + 1).toString("base64");
    assert.equal(readImage(`data:image/jpeg;base64,${justFits}`).error, undefined);
    assert.match(readImage(`data:image/jpeg;base64,${tooBig}`).error, /at most 4 MB/);
  });

  it("treats a missing image as required unless told otherwise", () => {
    assert.ok(readImage(undefined).error);
    assert.deepEqual(readImage("", { required: false }), { value: undefined });
  });
});

describe("sendStoredImage", () => {
  const updatedAt = new Date("2026-01-02T03:04:05Z");
  const version = String(updatedAt.getTime());

  it("serves the decoded bytes, cached for good when the version matches", () => {
    const res = mockRes();
    sendStoredImage(mockReq({ query: { v: version } }), res, { imageUrl: pngDataUrl, updatedAt });
    assert.equal(res.statusCode, 200);
    assert.ok(Buffer.isBuffer(res.body) && res.body.equals(PNG_BYTES));
    assert.equal(res.headers["content-type"], "image/png");
    assert.match(res.headers["cache-control"], /immutable/);
    assert.equal(res.headers.etag, `"${version}"`);
    assert.match(res.headers["content-security-policy"], /sandbox/);
  });

  it("makes an unversioned request revalidate", () => {
    const res = mockRes();
    sendStoredImage(mockReq(), res, { imageUrl: pngDataUrl, updatedAt });
    assert.match(res.headers["cache-control"], /must-revalidate/);
  });

  it("answers 304 when the browser already has this version", () => {
    const res = mockRes();
    sendStoredImage(
      mockReq({ headers: { "if-none-match": `"${version}"` } }),
      res,
      { imageUrl: pngDataUrl, updatedAt }
    );
    assert.equal(res.statusCode, 304);
    assert.equal(res.body, undefined);
  });

  it("redirects to a linked image and 404s without one", () => {
    const linked = mockRes();
    sendStoredImage(mockReq(), linked, { imageUrl: "https://example.com/a.jpg", updatedAt });
    assert.equal(linked.statusCode, 302);
    assert.equal(linked.redirectedTo, "https://example.com/a.jpg");

    const missing = mockRes();
    sendStoredImage(mockReq(), missing, null);
    assert.equal(missing.statusCode, 404);
  });
});

describe("gallery list", () => {
  it("leaves the image data out, links each image and pages by cursor", async (t) => {
    const rows = [3, 2, 1].map((n) => ({
      ...fakeDoc({ bio: `photo ${n}`, updatedAt: new Date(n * 1000) }),
    }));
    const query = fakeQuery(rows);
    let filter;
    t.mock.method(Gallery, "find", (f) => {
      filter = f;
      return query;
    });

    const res = mockRes();
    await getGalleryItems(mockReq({ query: { limit: "2", before: String(rows[0]._id) } }), res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(filter, { _id: { $lt: String(rows[0]._id) } });
    assert.deepEqual(query.calls.find(([m]) => m === "select"), ["select", "-imageUrl"]);
    assert.deepEqual(query.calls.find(([m]) => m === "limit"), ["limit", 3]);
    assert.equal(res.body.items.length, 2);
    assert.equal(res.body.nextCursor, String(rows[1]._id));
    assert.equal(res.body.items[0].imagePath, `/api/v1/gallery/${rows[0]._id}/image?v=3000`);
    assert.equal("imageUrl" in res.body.items[0], false);
  });

  it("keeps the uploader when another admin edits the caption", async (t) => {
    const uploader = fakeDoc({ role: "Admin" });
    const editor = fakeDoc({ role: "Super_Admin" });
    const item = fakeDoc({ bio: "Old", imageUrl: pngDataUrl, uploadedBy: uploader._id, updatedAt: new Date(1000) });
    t.mock.method(Gallery, "findById", async () => item);

    const res = mockRes();
    await updateGalleryItem(
      mockReq({ params: { id: String(item._id) }, body: { bio: "New" }, mongoUser: editor }),
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(item.bio, "New");
    assert.equal(item.uploadedBy, uploader._id);
  });

  it("rejects a malformed cursor", async (t) => {
    t.mock.method(Gallery, "find", () => fakeQuery([]));
    const res = mockRes();
    await getGalleryItems(mockReq({ query: { before: "nope" } }), res);
    assert.equal(res.statusCode, 400);
  });
});

describe("home banners", () => {
  const admin = fakeDoc({ role: "Admin" });

  it("needs an image to create the first banner", async (t) => {
    t.mock.method(Special, "findOne", () => fakeQuery(null));
    const res = mockRes();
    await banners.special.updateBanner(mockReq({ body: { text: "Hello" }, mongoUser: admin }), res);
    assert.equal(res.statusCode, 400);
  });

  it("keeps the current image when only the text changes", async (t) => {
    const banner = fakeDoc({ text: "Old", imageUrl: pngDataUrl, updatedAt: new Date(5000) });
    t.mock.method(Special, "findOne", () => fakeQuery(banner));
    const res = mockRes();
    await banners.special.updateBanner(mockReq({ body: { text: " New " }, mongoUser: admin }), res);

    assert.equal(res.statusCode, 200);
    assert.equal(banner.text, "New");
    assert.equal(banner.imageUrl, pngDataUrl);
    assert.equal(banner.saved, 1);
    assert.equal(res.body.item.imagePath, "/api/v1/special/image?v=5000");
    assert.equal("imageUrl" in res.body.item, false);
  });
});
