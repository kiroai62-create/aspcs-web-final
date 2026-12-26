import dotenv from "dotenv";
dotenv.config();

import fs from "fs";
import { assertProductionConfig, DATA_DIR, DB_PATH } from "./config";
assertProductionConfig(!fs.existsSync(DB_PATH));

import db from "./db"; // runs migrations + seeds as a side effect
import { createApp } from "./app";

const PORT = parseInt(process.env.PORT || "4000", 10);
const app = createApp();

// No host argument: Node binds to :: (IPv4 + IPv6) when available, which Railway private networking needs.
const server = app.listen(PORT, () => {
  console.log(`ASPCS backend listening on port ${PORT} (data: ${DATA_DIR})`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
