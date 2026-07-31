import app from "./app.js";
import { migrateSchema } from "./db/migration.js";
import { healthCheck } from "./services/healthCheck.js";

async function startServer() {
  try {
    const health = await healthCheck();

    if (!health) {
      console.error("Server is not healthy");
      process.exit(1);
    }

    await migrateSchema();

    app.listen(8080, () => {
      console.log("Server running at http://localhost:8080");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
  }
}

void startServer();
