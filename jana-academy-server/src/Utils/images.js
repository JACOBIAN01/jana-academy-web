// Images are stored in MongoDB as base64 data URLs, or as a link to an image
// hosted elsewhere. List responses never carry the image itself: clients load
// it from a per-image URL that the browser can cache.

/** Largest accepted image, after base64 decoding. */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_LINK_LENGTH = 2048;

// Raster formats only: an SVG can carry script.
const UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const DATA_URL_PATTERN = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,(.*)$/is;
const BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;

/** Decoded size of a base64 string, without decoding it. */
function base64ByteLength(base64) {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function isHttpLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Validates an image sent by a client: a base64 data URL of a raster image of
 * at most MAX_IMAGE_BYTES, or an http(s) link.
 * Returns `{ value }`, `{ value: undefined }` for an optional field that was
 * not sent, or `{ error }` with a message for a 400 response.
 *
 * @param {unknown} value
 * @param {{ required?: boolean }} [options]
 * @returns {{ value?: string, error?: string }}
 */
function readImage(value, { required = true } = {}) {
  if (value === undefined || value === null || value === "") {
    return required ? { error: "An image is required" } : { value: undefined };
  }
  if (typeof value !== "string") {
    return { error: "Image must be a data URL or a link" };
  }

  const trimmed = value.trim();
  const dataUrl = DATA_URL_PATTERN.exec(trimmed);
  if (dataUrl) {
    const mimeType = dataUrl[1].toLowerCase();
    const base64 = dataUrl[2];
    if (!UPLOAD_MIME_TYPES.has(mimeType)) {
      return { error: "Image must be a JPEG, PNG, WebP, GIF or AVIF file" };
    }
    if (base64.length % 4 !== 0 || !BASE64_PATTERN.test(base64)) {
      return { error: "Image data is not valid base64" };
    }
    if (base64ByteLength(base64) > MAX_IMAGE_BYTES) {
      return { error: `Image must be at most ${MAX_IMAGE_BYTES / (1024 * 1024)} MB` };
    }
    return { value: `data:${mimeType};base64,${base64}` };
  }

  if (trimmed.length > MAX_LINK_LENGTH || !isHttpLink(trimmed)) {
    return { error: "Image must be an uploaded file or an http(s) link" };
  }
  return { value: trimmed };
}

/** Changes whenever the document (and so possibly its image) changes. */
function imageVersion(doc) {
  const updatedAt = doc.updatedAt instanceof Date ? doc.updatedAt : new Date(doc.updatedAt);
  return String(updatedAt.getTime());
}

/** The API path a client loads an image from. Versioned, so it can be cached for good. */
function imagePath(basePath, doc) {
  return `/api/v1${basePath}?v=${imageVersion(doc)}`;
}

/**
 * Sends the image stored on a document: the decoded bytes for a data URL, or a
 * redirect for a link. A request whose `v` matches the current version may be
 * cached for a year; anything else must revalidate.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {{ imageUrl?: string, updatedAt: Date } | null} doc
 */
function sendStoredImage(req, res, doc) {
  if (!doc || !doc.imageUrl) {
    return res.status(404).json({ message: "Image not found" });
  }

  const version = imageVersion(doc);
  const etag = `"${version}"`;
  res.set("ETag", etag);
  res.set(
    "Cache-Control",
    req.query.v === version
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate"
  );

  if (req.headers["if-none-match"] === etag) {
    return res.status(304).end();
  }

  return sendImageData(res, doc.imageUrl);
}

/** The decoded bytes of a stored data URL, or a redirect for a link. */
function sendImageData(res, imageUrl) {
  const dataUrl = DATA_URL_PATTERN.exec(imageUrl || "");
  if (dataUrl) {
    const mimeType = dataUrl[1].toLowerCase();
    // Older uploads were not checked; never let a stored file act as a page.
    res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    res.set("X-Content-Type-Options", "nosniff");
    res.type(mimeType.startsWith("image/") ? mimeType : "application/octet-stream");
    return res.send(Buffer.from(dataUrl[2], "base64"));
  }

  if (imageUrl && isHttpLink(imageUrl)) {
    return res.redirect(302, imageUrl);
  }
  return res.status(404).json({ message: "Image not found" });
}

/**
 * Sends an image whose address changes whenever the image does (it carries
 * a key that is replaced with each new image), so it can be cached for good.
 */
function sendKeyedImage(res, imageUrl) {
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  return sendImageData(res, imageUrl);
}

module.exports = {
  MAX_IMAGE_BYTES,
  readImage,
  imagePath,
  sendStoredImage,
  sendKeyedImage,
};
