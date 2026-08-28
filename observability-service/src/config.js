/**
 * Environment-based configuration for the Observability Service.
 */
const config = {
  port: parseInt(process.env.OBS_SERVICE_PORT || "3001", 10),
  host: process.env.OBS_SERVICE_HOST || "0.0.0.0",
  mongoUri:
    process.env.MONGO_URI ||
    "mongodb://admin:admin_secret@mongodb:27017/observability_db?authSource=admin",
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",")
    : ["*"],
};

module.exports = config;
