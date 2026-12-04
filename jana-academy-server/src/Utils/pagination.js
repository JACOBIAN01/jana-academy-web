const { isValidObjectId } = require("./validate");

/**
 * Reads `?limit=` as a whole number between 1 and `max`, falling back to
 * `fallback` when it is missing or invalid.
 * @param {unknown} value
 * @param {{ fallback: number, max: number }} options
 */
function readLimit(value, { fallback, max }) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1) return fallback;
  return Math.min(limit, max);
}

/**
 * Reads `?page=` as a whole number of at least 1 (default 1).
 * @param {unknown} value
 */
function readPage(value) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * Reads the `?before=` cursor of a newest-first list: the `_id` of the last
 * item already shown. Returns `{ value }`, `{ value: undefined }` when absent,
 * or `{ error }`.
 * @param {unknown} value
 */
function readCursor(value) {
  if (value === undefined || value === "") return { value: undefined };
  if (!isValidObjectId(value)) return { error: "before must be an item id" };
  return { value };
}

/**
 * Splits a query result fetched with `limit + 1` rows into the page and the
 * cursor for the next one (null on the last page).
 * @template {{ _id: unknown }} T
 * @param {T[]} rows
 * @param {number} limit
 * @returns {{ items: T[], nextCursor: string | null }}
 */
function toCursorPage(rows, limit) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? String(items[items.length - 1]._id) : null,
  };
}

module.exports = { readLimit, readPage, readCursor, toCursorPage };
