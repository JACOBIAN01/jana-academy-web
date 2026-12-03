const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

/**
 * True when the value is a 24-character hex MongoDB ObjectId string.
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidObjectId(value) {
  return typeof value === "string" && OBJECT_ID_PATTERN.test(value);
}

/**
 * Validates a text field from a request body.
 * Returns `{ value }` with the trimmed string (or `undefined` when an optional
 * field was not sent), or `{ error }` with a message suitable for a 400 response.
 *
 * @param {unknown} value Raw value from req.body
 * @param {{ field: string, max: number, required?: boolean }} options
 * @returns {{ value?: string, error?: string }}
 */
function readText(value, { field, max, required = false }) {
  if (value === undefined || value === null) {
    return required ? { error: `${field} is required` } : { value: undefined };
  }
  if (typeof value !== "string") {
    return { error: `${field} must be text` };
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    return { error: `${field} is required` };
  }
  if (trimmed.length > max) {
    return { error: `${field} must be at most ${max} characters` };
  }
  return { value: trimmed };
}

/**
 * Express `router.param` handler that rejects malformed ObjectId route params
 * with a 400 instead of letting Mongoose throw a CastError (500).
 */
function rejectInvalidObjectIdParam(req, res, next, value, name) {
  if (!isValidObjectId(value)) {
    return res.status(400).json({ message: `Invalid ${name}` });
  }
  next();
}

module.exports = {
  isValidObjectId,
  readText,
  rejectInvalidObjectIdParam,
};
