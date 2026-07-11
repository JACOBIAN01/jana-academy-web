const YearlyQuiz = require("../Schema/yearlyQuizSchema");
const JAQPL = require("../Schema/jaqplSchema");

// Default seeding data if database collection is empty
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

// --- Yearly Quiz Results Controllers ---

async function getYearlyResults(req, res) {
  try {
    let results = await YearlyQuiz.find().sort({ year: 1 });
    if (results.length === 0) {
      // Seed default data
      await YearlyQuiz.insertMany(defaultYearly);
      results = await YearlyQuiz.find().sort({ year: 1 });
    }
    return res.status(200).json(results);
  } catch (error) {
    console.error("Get Yearly Results Error:", error);
    return res.status(500).json({ message: "Failed to fetch yearly results" });
  }
}

async function createYearlyResult(req, res) {
  try {
    const { year, first, second, third } = req.body;

    if (!year || !first || !second || !third) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check duplicate year
    const existing = await YearlyQuiz.findOne({ year });
    if (existing) {
      return res.status(400).json({ message: `Result for year ${year} already exists` });
    }

    const newResult = await YearlyQuiz.create({
      year: Number(year),
      first,
      second,
      third,
      uploadedBy: req.mongoUser._id,
    });

    return res.status(201).json({
      message: "Yearly result created successfully",
      result: newResult,
    });
  } catch (error) {
    console.error("Create Yearly Result Error:", error);
    return res.status(500).json({ message: "Failed to create yearly result" });
  }
}

async function updateYearlyResult(req, res) {
  try {
    const { id } = req.params;
    const { year, first, second, third } = req.body;

    const result = await YearlyQuiz.findById(id);
    if (!result) {
      return res.status(404).json({ message: "Yearly result record not found" });
    }

    if (year !== undefined) {
      // check duplicate year
      if (Number(year) !== result.year) {
        const existing = await YearlyQuiz.findOne({ year });
        if (existing) {
          return res.status(400).json({ message: `Result for year ${year} already exists` });
        }
      }
      result.year = Number(year);
    }
    if (first !== undefined) result.first = first;
    if (second !== undefined) result.second = second;
    if (third !== undefined) result.third = third;

    await result.save();

    return res.status(200).json({
      message: "Yearly result updated successfully",
      result,
    });
  } catch (error) {
    console.error("Update Yearly Result Error:", error);
    return res.status(500).json({ message: "Failed to update yearly result" });
  }
}

async function deleteYearlyResult(req, res) {
  try {
    const { id } = req.params;
    const deleted = await YearlyQuiz.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Yearly result record not found" });
    }
    return res.status(200).json({ message: "Yearly result deleted successfully" });
  } catch (error) {
    console.error("Delete Yearly Result Error:", error);
    return res.status(500).json({ message: "Failed to delete yearly result" });
  }
}

// --- JAQPL Results Controllers ---

async function getJaqplResults(req, res) {
  try {
    let results = await JAQPL.find().sort({ year: 1 });
    if (results.length === 0) {
      // Seed default data
      await JAQPL.insertMany(defaultJaqpl);
      results = await JAQPL.find().sort({ year: 1 });
    }
    return res.status(200).json(results);
  } catch (error) {
    console.error("Get JAQPL Results Error:", error);
    return res.status(500).json({ message: "Failed to fetch JAQPL results" });
  }
}

async function createJaqplResult(req, res) {
  try {
    const { year, champion, runner_up } = req.body;

    if (!year || !champion || !runner_up) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check duplicate year
    const existing = await JAQPL.findOne({ year });
    if (existing) {
      return res.status(400).json({ message: `Result for year ${year} already exists` });
    }

    const newResult = await JAQPL.create({
      year: Number(year),
      champion,
      runner_up,
      uploadedBy: req.mongoUser._id,
    });

    return res.status(201).json({
      message: "JAQPL result created successfully",
      result: newResult,
    });
  } catch (error) {
    console.error("Create JAQPL Result Error:", error);
    return res.status(500).json({ message: "Failed to create JAQPL result" });
  }
}

async function updateJaqplResult(req, res) {
  try {
    const { id } = req.params;
    const { year, champion, runner_up } = req.body;

    const result = await JAQPL.findById(id);
    if (!result) {
      return res.status(404).json({ message: "JAQPL result record not found" });
    }

    if (year !== undefined) {
      // check duplicate year
      if (Number(year) !== result.year) {
        const existing = await JAQPL.findOne({ year });
        if (existing) {
          return res.status(400).json({ message: `Result for year ${year} already exists` });
        }
      }
      result.year = Number(year);
    }
    if (champion !== undefined) result.champion = champion;
    if (runner_up !== undefined) result.runner_up = runner_up;

    await result.save();

    return res.status(200).json({
      message: "JAQPL result updated successfully",
      result,
    });
  } catch (error) {
    console.error("Update JAQPL Result Error:", error);
    return res.status(500).json({ message: "Failed to update JAQPL result" });
  }
}

async function deleteJaqplResult(req, res) {
  try {
    const { id } = req.params;
    const deleted = await JAQPL.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "JAQPL result record not found" });
    }
    return res.status(200).json({ message: "JAQPL result deleted successfully" });
  } catch (error) {
    console.error("Delete JAQPL Result Error:", error);
    return res.status(500).json({ message: "Failed to delete JAQPL result" });
  }
}

module.exports = {
  getYearlyResults,
  createYearlyResult,
  updateYearlyResult,
  deleteYearlyResult,
  getJaqplResults,
  createJaqplResult,
  updateJaqplResult,
  deleteJaqplResult,
};
