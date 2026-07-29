import { Router } from "express";
import { healthCheck } from "../services/healthCheck.js";

const router = Router();

router.get("/", (request, response) => {
  response.send("Hello, World!");
});

router.get("/health", healthCheck);

export default router;
