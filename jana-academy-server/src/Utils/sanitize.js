/**
 * Sanitizes input string to prevent XSS injection.
 * @param {string} str Input text
 * @returns {string} Sanitized text
 */
function sanitizeText(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;")
    .trim();
}

module.exports = {
  sanitizeText,
};
