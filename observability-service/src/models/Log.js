const mongoose = require("mongoose");

/**
 * Log — stores structured log entries for AI executions.
 */
const logSchema = new mongoose.Schema(
  {
    execution_id: { type: String, required: true, index: true },
    level: {
      type: String,
      enum: ["info", "warn", "error", "debug"],
      default: "info",
      index: true,
    },
    message: { type: String, required: true },
    model: { type: String },
    status: { type: String },
    latency_ms: { type: Number },
    total_tokens: { type: Number },
    error_message: { type: String },
    user_prompt_preview: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Log", logSchema);
