import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { successResponse } from "../utils/api-response-utils.js";
import getResourceName from "../utils/getResourceName.js";
import { dynamicResourceInsert, dynamicResourceRead, dynamicResourceUpdate } from "../services/dynamic-resource-operations.js";
import parseQuery from "../utils/parseQuery.js";

const router = Router();

router.get("/:resource", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const result = await dynamicResourceRead(
      getResourceName(request),
      parseQuery(request),
    );

    response.send(successResponse("Fetched resource successfully", result));
  }
  catch (error) {
    next(error);
  }
});

router.post("/:resource", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const result = await dynamicResourceInsert(getResourceName(request), request.body);

    response
      .status(201)
      .send(successResponse("Created resource successfully", result));
  } catch (error) {
    next(error);
  }
});

router.put("/:resource/:id", async (request, response, next) => {
  try {
    const resource = getResourceName(request);
    const updated = await dynamicResourceUpdate(
      resource,
      Number(request.params.id),
      request.body,
      false
    );

    response.json(successResponse("Resource replaced successfully", updated));
  } catch (error) {
    next(error);
  }
});

router.patch("/:resource/:id", async (request, response, next) => {
  try {
    const resource = getResourceName(request);
    const updated = await dynamicResourceUpdate(
      resource,
      Number(request.params.id),
      request.body,
      true
    );

    response.json(successResponse("Resource updated successfully", updated));
  } catch (error) {
    next(error);
  }
});

export default router;
