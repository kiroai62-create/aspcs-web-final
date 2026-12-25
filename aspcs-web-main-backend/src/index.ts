import dotenv from "dotenv";
dotenv.config();

import "./db"; // triggers migration + first-run seed as a side effect
import { createApp } from "./app";

const PORT = parseInt(process.env.PORT || "4000", 10);

const app = createApp();

app.listen(PORT, () => {
  console.log(`\n🚀 ASPCS backend listening on http://localhost:${PORT}`);
  console.log(`   API base:   http://localhost:${PORT}/api/v1`);
  console.log(`   Health:     http://localhost:${PORT}/health`);
  console.log(`   Uploads:    http://localhost:${PORT}/uploads/<file>\n`);
});
