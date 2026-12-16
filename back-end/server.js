require("dotenv").config({ path: require("node:path").join(__dirname, ".env") });

const app = require("./app");
const { pool } = require("./config/database");

function validateEnvironment() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Copy .env.example to .env and configure Neon.");
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a secret of at least 32 characters.");
  }
}

async function startServer() {
  validateEnvironment();
  await pool.query("SELECT 1");
  const port = Number(process.env.PORT) || 4000;
  const server = app.listen(port, () => {
    console.log(`Daily Expense API listening on port ${port}.`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; closing server.`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

if (require.main === module) {
  startServer().catch(async (error) => {
    console.error("Could not start API:", error.message);
    await pool.end();
    process.exitCode = 1;
  });
}

module.exports = { startServer };
