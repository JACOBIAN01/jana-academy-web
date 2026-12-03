/**
 * Seeds the historical Yearly Quiz and JAQPL results into an empty or new
 * database (for example a local dev database).
 *
 * Run from jana-academy-server/:
 *   npm run seed:results -- --dry-run   # list years that would be added
 *   npm run seed:results                # add them
 *
 * It only inserts years that are missing and never changes an existing record.
 * Note that it re-adds a default year an admin deleted on purpose, so only run
 * it on databases that should have the full history.
 */
const YearlyQuiz = require("../src/Schema/yearlyQuizSchema");
const JAQPL = require("../src/Schema/jaqplSchema");
const { withDatabase } = require("./lib/db");

// Historical results shown on the Home page.
const defaultYearly = [
  {
    year: 2022,
    first: "Subhashis Chanda (Kolkata)",
    second: "Swagatam Guin (Purba Bardhaman)",
    third: "Subhranil De (Paschim Medinipur)",
  },
  {
    year: 2023,
    first: "Subhashis Chanda (Kolkata)",
    second: "Swagatam Guin (Purba Bardhaman)",
    third: "Ishita Guin (Purba Bardhaman)",
  },
  {
    year: 2024,
    first: "Subhashis Chanda (Kolkata)",
    second: "Swagatam Guin (Purba Bardhaman)",
    third: "Sundar Chattopadhyay (North 24 Parganas)",
  },
  {
    year: 2025,
    first: "Ankit Dey (Paschim Medinipur)",
    second: "Susnata Maity (South 24 Parganas)",
    third: "Swagatam Guin (Purba Bardhaman)",
  },
];

const defaultJaqpl = [
  {
    year: 2022,
    champion: "Nandakumar Info Maniac",
    runner_up: "The Musketeers",
  },
  {
    year: 2023,
    champion: "Satan's Hideout",
    runner_up: "Satan's Hideout",
  },
  {
    year: 2024,
    champion: "North 24 Parganas",
    runner_up: "Bardhaman",
  },
  {
    year: 2025,
    champion: "North 24 Parganas",
    runner_up: "Hooghly",
  },
  {
    year: 2026,
    champion: "Syndicate of Bongaon",
    runner_up: "Night Dementors",
  },
];

async function insertMissingYears(Model, rows, dryRun) {
  const existing = await Model.find({ year: { $in: rows.map((r) => r.year) } }, { year: 1 }).lean();
  const existingYears = new Set(existing.map((r) => r.year));
  const missing = rows.filter((r) => !existingYears.has(r.year));

  for (const row of missing) {
    console.log(`${Model.modelName}: ${dryRun ? "would add" : "adding"} ${row.year}`);
  }
  if (!dryRun && missing.length > 0) {
    // Upsert on year with $setOnInsert so a concurrent insert is never overwritten.
    await Model.bulkWrite(
      missing.map((row) => ({
        updateOne: { filter: { year: row.year }, update: { $setOnInsert: row }, upsert: true },
      }))
    );
  }
  return missing.length;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  await withDatabase(async () => {
    const yearly = await insertMissingYears(YearlyQuiz, defaultYearly, dryRun);
    const jaqpl = await insertMissingYears(JAQPL, defaultJaqpl, dryRun);
    console.log(`${dryRun ? "Dry run: would add" : "Added"} ${yearly} yearly and ${jaqpl} JAQPL result(s).`);
  });
}

if (require.main === module) {
  main();
}

module.exports = { defaultYearly, defaultJaqpl, insertMissingYears };
