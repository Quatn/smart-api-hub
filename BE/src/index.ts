import express from "express";
import indexRouter from "./routes/index.js";
import resourceRouter from "./routes/resource.js";
import { healthCheck } from "./services/healthCheck.js";

const app = express();

app.use(indexRouter);
app.use(resourceRouter);

async function startServer() {
  try {
    const health = await healthCheck();
    if (!health) {
      console.error("Server is not healthy");
      process.exit(1);
    }
    await migrateSchema(db);

    app.listen(8080, () => {
      console.log("Server running at http://localhost:8080");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await db.destroy();
    process.exit(1);
  }
}

void startServer();
