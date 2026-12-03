const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });
const mongoose = require("mongoose");

/**
 * Connects to MONGO_URI (from jana-academy-server/.env or the environment),
 * runs `task`, and always disconnects afterwards.
 * @param {(connection: import("mongoose").Connection) => Promise<void>} task
 */
async function withDatabase(task) {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Add it to jana-academy-server/.env or the environment.");
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    await task(mongoose.connection);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

module.exports = { withDatabase };
