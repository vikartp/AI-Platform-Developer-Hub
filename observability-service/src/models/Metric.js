const mongoose = require("mongoose");

/**
 * Metric — stores per-execution performance metrics.
 * MongoDB is ideal here for flexible, time-series-like data.
 */
const metricSchema = new mongoose.Schema(
  {
    execution_id: { type: String, required: true, index: true },
    model: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["success", "error"],
      required: true,
      index: true,
    },
    latency_ms: { type: Number, required: true },
    prompt_tokens: { type: Number, default: 0 },
    completion_tokens: { type: Number, default: 0 },
    total_tokens: { type: Number, default: 0 },
    temperature: { type: Number },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Metric", metricSchema);
