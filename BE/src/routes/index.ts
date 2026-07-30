import { Router } from "express";
import { healthCheck } from "../services/healthCheck.js";
import { successResponse } from "../utils/api-response-utils.js";

const router = Router();

router.get("/", (request, response) => {
  response.send(successResponse("Fetch / successfully", "Hello, World!"));
});

router.get("/health", async (request, response) => {
  const health = await healthCheck();
  if (health) {
    response.send(successResponse("Server is healthy", {
      status: "ok",
      uptime: process.uptime(),
    }));
  }
  else {
    response.send(successResponse("Server is not healthy", {
      status: "unhealthy",
      uptime: process.uptime(),
    }));
  }
});

export default router;
