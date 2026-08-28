const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const config = require("./config");
const { connectDatabase } = require("./database");
const metricsRoutes = require("./routes/metrics");
const logsRoutes = require("./routes/logs");
const healthRoutes = require("./routes/health");

const app = express();
const server = http.createServer(app);

// Socket.io for real-time streaming to the frontend
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Make io accessible in routes via req.app.get('io')
app.set("io", io);

// ── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(
      `${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`
    );
  });
  next();
});

// ── Routes ─────────────────────────────────────────────────
app.use("/api/metrics", metricsRoutes);
app.use("/api/logs", logsRoutes);
app.use("/api/health", healthRoutes);

// Root route
app.get("/", (req, res) => {
  res.json({
    service: "AI Platform — Observability Service",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      metrics: "/api/metrics",
      metricsSummary: "/api/metrics/summary",
      logs: "/api/logs",
      websocket: "ws://localhost:" + config.port,
    },
  });
});

// ── Socket.io Events ───────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`🔌  Client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`🔌  Client disconnected: ${socket.id}`);
  });
});

// ── Start Server ───────────────────────────────────────────
async function start() {
  try {
    await connectDatabase();

    server.listen(config.port, config.host, () => {
      console.log(
        `🚀  Observability Service running at http://${config.host}:${config.port}`
      );
    });
  } catch (err) {
    console.error("Failed to start Observability Service:", err);
    process.exit(1);
  }
}

start();
