import { Router } from "express";
import type { Request, Response } from "express";
import { dynamicResourceAccess } from "../services/dynamicResourceAccess.js";
import { successResponse } from "../utils/api-response-utils.js";

const router = Router();

router.get("/:resource", async (request: Request, response: Response) => {
  const result = await dynamicResourceAccess({
    type: "READ",
    table: "books",
    data: request.body
  });

  response.send(successResponse("Fetched resource successfully", result));
});

export default router;
