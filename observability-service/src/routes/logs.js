const express = require("express");
const Log = require("../models/Log");

const router = express.Router();

/**
 * POST /api/logs — Ingest a new log entry from the AI service.
 */
router.post("/", async (req, res) => {
  try {
    const log = new Log(req.body);
    await log.save();

    // Emit real-time event via Socket.io
    const io = req.app.get("io");
    if (io) {
      io.emit("new-log", log);
    }

    res.status(201).json({ success: true, data: log });
  } catch (err) {
    console.error("Error ingesting log:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/logs — Get logs with optional filtering.
 * Query params: level, model, from, to, limit
 */
router.get("/", async (req, res) => {
  try {
    const { level, model, from, to, limit = 100 } = req.query;

    const filter = {};
    if (level) filter.level = level;
    if (model) filter.model = model;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }

    const logs = await Log.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: logs, count: logs.length });
  } catch (err) {
    console.error("Error fetching logs:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
