const mongoose = require("mongoose");
const config = require("./config");

/**
 * Connect to MongoDB with retry logic.
 */
async function connectDatabase() {
  const maxRetries = 5;
  let retries = 0;

  while (retries < maxRetries) {
    try {
      await mongoose.connect(config.mongoUri);
      console.log("✅  Connected to MongoDB");
      return;
    } catch (err) {
      retries++;
      console.error(
        `❌  MongoDB connection attempt ${retries}/${maxRetries} failed:`,
        err.message
      );
      if (retries < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  }

  throw new Error("Could not connect to MongoDB after multiple attempts");
}

module.exports = { connectDatabase };
