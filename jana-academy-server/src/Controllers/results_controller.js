const YearlyQuiz = require("../Schema/yearlyQuizSchema");
const JAQPL = require("../Schema/jaqplSchema");
const { readText } = require("../Utils/validate");

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const MAX_NAME_LENGTH = 200;

/**
 * Reads a year sent as a number or a numeric string ("2024").
 * Returns `{ value }`, `{ value: undefined }` for an optional year that was
 * not sent, or `{ error }`.
 */
function readYear(value, { required }) {
  if (value === undefined) {
    return required ? { error: "year is required" } : { value: undefined };
  }
  const year =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{4}$/.test(value.trim())
        ? Number(value.trim())
        : NaN;
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
    return { error: `year must be a whole number between ${MIN_YEAR} and ${MAX_YEAR}` };
  }
  return { value: year };
}

/**
 * Historical results (Yearly Quiz podium, JAQPL final): one record per year.
 * Both kinds work the same way and differ only in their name fields.
 *
 * @param {import("mongoose").Model<any>} Model
 * @param {{ label: string, noun: string, fields: Record<string, string> }} options
 *   `label` starts messages ("Yearly result created"), `noun` is used inside
 *   them ("Failed to create yearly result"); `fields` maps each name field to
 *   how messages call it.
 */
function createResultsController(Model, { label, noun, fields }) {
  /**
   * Validates a create (every field required) or a partial update (only the
   * fields sent, none of them empty). Returns `{ values }` or `{ error }`.
   */
  function readResult(body, { partial }) {
    const values = {};
    const year = readYear(body.year, { required: !partial });
    if (year.error) return { error: year.error };
    if (year.value !== undefined) values.year = year.value;

    for (const [field, name] of Object.entries(fields)) {
      const text = readText(body[field], {
        field: name,
        max: MAX_NAME_LENGTH,
        required: !partial || body[field] !== undefined,
      });
      if (text.error) return { error: text.error };
      if (text.value !== undefined) values[field] = text.value;
    }
    return { values };
  }

  const duplicateYear = (res, year) =>
    res.status(400).json({ message: `Result for year ${year} already exists` });

  async function list(req, res) {
    try {
      // Historical results are seeded once with `npm run seed:results`, never
      // here: seeding on read brought deleted results back.
      // The list is public, so it leaves out which admin uploaded each result.
      const results = await Model.find().select("-uploadedBy").sort({ year: 1 });
      return res.status(200).json(results);
    } catch (error) {
      console.error(`Get ${label}s Error:`, error);
      return res.status(500).json({ message: `Failed to fetch ${noun}s` });
    }
  }

  async function create(req, res) {
    try {
      const result = readResult(req.body || {}, { partial: false });
      if (result.error) {
        return res.status(400).json({ message: result.error });
      }
      const { values } = result;

      if (await Model.exists({ year: values.year })) {
        return duplicateYear(res, values.year);
      }

      const created = await Model.create({ ...values, uploadedBy: req.mongoUser._id });
      return res.status(201).json({
        message: `${label} created successfully`,
        result: created,
      });
    } catch (error) {
      // Lost a race with another create for the same year (unique index).
      if (error.code === 11000) return duplicateYear(res, (req.body || {}).year);
      console.error(`Create ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to create ${noun}` });
    }
  }

  async function update(req, res) {
    try {
      const parsed = readResult(req.body || {}, { partial: true });
      if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
      }
      const { values } = parsed;

      const record = await Model.findById(req.params.id);
      if (!record) {
        return res.status(404).json({ message: `${label} record not found` });
      }

      if (values.year !== undefined && values.year !== record.year) {
        if (await Model.exists({ year: values.year })) {
          return duplicateYear(res, values.year);
        }
      }

      Object.assign(record, values);
      await record.save();

      return res.status(200).json({
        message: `${label} updated successfully`,
        result: record,
      });
    } catch (error) {
      if (error.code === 11000) return duplicateYear(res, (req.body || {}).year);
      console.error(`Update ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to update ${noun}` });
    }
  }

  async function remove(req, res) {
    try {
      const deleted = await Model.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: `${label} record not found` });
      }
      return res.status(200).json({ message: `${label} deleted successfully` });
    } catch (error) {
      console.error(`Delete ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to delete ${noun}` });
    }
  }

  return { list, create, update, remove };
}

const yearly = createResultsController(YearlyQuiz, {
  label: "Yearly result",
  noun: "yearly result",
  fields: { first: "1st place", second: "2nd place", third: "3rd place" },
});
const jaqpl = createResultsController(JAQPL, {
  label: "JAQPL result",
  noun: "JAQPL result",
  fields: { champion: "Champion", runner_up: "Runner-up" },
});

module.exports = {
  getYearlyResults: yearly.list,
  createYearlyResult: yearly.create,
  updateYearlyResult: yearly.update,
  deleteYearlyResult: yearly.remove,
  getJaqplResults: jaqpl.list,
  createJaqplResult: jaqpl.create,
  updateJaqplResult: jaqpl.update,
  deleteJaqplResult: jaqpl.remove,
};
