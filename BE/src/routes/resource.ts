import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { dynamicResourceAccess } from "../services/dynamicResourceAccess.js";
import { successResponse } from "../utils/api-response-utils.js";
import { getTableSchema } from "../db/schemaRegistry.js";
import { ApiError } from "../lib/errors/ApiError.js";
import getResourceName from "../utils/getResourceName.js";

const router = Router();

router.get("/:resource", async (request: Request, response: Response) => {
  const result = await dynamicResourceAccess({
    type: "READ",
    table: getResourceName(request),
    data: request.body
  });

  response.send(successResponse("Fetched resource successfully", result));
});

router.post("/:resource", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const result = await dynamicResourceAccess({
      type: "INSERT",
      table: getResourceName(request),
      data: request.body,
    });

    response
      .status(201)
      .send(successResponse("Created resource successfully", result));
  } catch (error) {
    next(error);
  }
});

export default router;
