/**
 * One-time migration: decode the HTML entities that the old sanitizeText()
 * helper wrote into Question.questionText and Session.name, which made the UI
 * show text like "What&#x27;s 1&#x2F;2?".
 *
 * Run from jana-academy-server/ right after deploying the code that stops
 * escaping on write:
 *   npm run migrate:decode-entities -- --dry-run   # list what would change
 *   npm run migrate:decode-entities                # apply
 *
 * The run is recorded in the `migrations` collection and will not apply twice,
 * because a second pass would also decode text that legitimately contains
 * something like "&lt;". Pass --force to override.
 */
const Question = require("../src/Schema/questionSchema");
const Session = require("../src/Schema/sessionSchema");
const { withDatabase } = require("./lib/db");

const MIGRATION_ID = "2026-12-decode-html-entities";
const ENTITY_PATTERN = "&(amp|lt|gt|quot|#x27|#x2F);";

/**
 * Exact inverse of the old sanitizeText(). "&amp;" is decoded last because
 * "&" was encoded first, so a literal "&lt;" typed by a user round-trips.
 * @param {string} text
 */
function decodeSanitizedText(text) {
  return text
    .replace(/&#x2F;/g, "/")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

async function decodeField(Model, field, dryRun) {
  const docs = await Model.find(
    { [field]: { $regex: ENTITY_PATTERN } },
    { [field]: 1 }
  ).lean();

  const ops = [];
  for (const doc of docs) {
    const decoded = decodeSanitizedText(doc[field]);
    if (decoded === doc[field]) continue;
    console.log(`${Model.modelName} ${doc._id}: ${JSON.stringify(doc[field])} -> ${JSON.stringify(decoded)}`);
    ops.push({
      updateOne: {
        // Match the old value too, so a concurrent edit is never overwritten.
        filter: { _id: doc._id, [field]: doc[field] },
        update: { $set: { [field]: decoded } },
        timestamps: false,
      },
    });
  }

  if (!dryRun && ops.length > 0) {
    await Model.bulkWrite(ops);
  }
  return ops.length;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const force = process.argv.includes("--force");

  await withDatabase(async (connection) => {
    const migrations = connection.collection("migrations");
    const previous = await migrations.findOne({ _id: MIGRATION_ID });
    if (previous && !force) {
      console.log(`Already applied on ${previous.appliedAt.toISOString()}. Use --force to run again.`);
      return;
    }

    const questions = await decodeField(Question, "questionText", dryRun);
    const sessions = await decodeField(Session, "name", dryRun);

    if (dryRun) {
      console.log(`Dry run: would update ${questions} question(s) and ${sessions} session(s).`);
      return;
    }

    await migrations.updateOne(
      { _id: MIGRATION_ID },
      { $set: { appliedAt: new Date(), questions, sessions } },
      { upsert: true }
    );
    console.log(`Updated ${questions} question(s) and ${sessions} session(s).`);
  });
}

if (require.main === module) {
  main();
}

module.exports = { decodeSanitizedText, decodeField };
