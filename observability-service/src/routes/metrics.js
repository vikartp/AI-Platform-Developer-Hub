const express = require("express");
const Metric = require("../models/Metric");

const router = express.Router();

/**
 * POST /api/metrics — Ingest a new metric from the AI service.
 */
router.post("/", async (req, res) => {
  try {
    const metric = new Metric(req.body);
    await metric.save();

    // Emit real-time event via Socket.io (attached in index.js)
    const io = req.app.get("io");
    if (io) {
      io.emit("new-metric", metric);
    }

    res.status(201).json({ success: true, data: metric });
  } catch (err) {
    console.error("Error ingesting metric:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/metrics — Get metrics with optional filtering.
 * Query params: model, status, from, to, limit
 */
router.get("/", async (req, res) => {
  try {
    const { model, status, from, to, limit = 100 } = req.query;

    const filter = {};
    if (model) filter.model = model;
    if (status) filter.status = status;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const metrics = await Metric.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: metrics, count: metrics.length });
  } catch (err) {
    console.error("Error fetching metrics:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/metrics/summary — Aggregated metrics for dashboard cards.
 */
router.get("/summary", async (req, res) => {
  try {
    const totalRequests = await Metric.countDocuments();
    const successCount = await Metric.countDocuments({ status: "success" });
    const errorCount = await Metric.countDocuments({ status: "error" });

    const avgLatency = await Metric.aggregate([
      { $match: { status: "success" } },
      { $group: { _id: null, avg: { $avg: "$latency_ms" } } },
    ]);

    const totalTokens = await Metric.aggregate([
      { $group: { _id: null, total: { $sum: "$total_tokens" } } },
    ]);

    const modelBreakdown = await Metric.aggregate([
      {
        $group: {
          _id: "$model",
          count: { $sum: 1 },
          avgLatency: { $avg: "$latency_ms" },
          totalTokens: { $sum: "$total_tokens" },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Latency over time (last 24 hours, bucketed by hour)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const latencyOverTime = await Metric.aggregate([
      { $match: { timestamp: { $gte: twentyFourHoursAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%dT%H:00:00Z", date: "$timestamp" },
          },
          avgLatency: { $avg: "$latency_ms" },
          count: { $sum: 1 },
          avgTokens: { $avg: "$total_tokens" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        totalRequests,
        successCount,
        errorCount,
        errorRate: totalRequests > 0 ? ((errorCount / totalRequests) * 100).toFixed(2) : 0,
        avgLatencyMs: avgLatency[0]?.avg?.toFixed(2) || 0,
        totalTokens: totalTokens[0]?.total || 0,
        modelBreakdown,
        latencyOverTime,
      },
    });
  } catch (err) {
    console.error("Error fetching metrics summary:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
