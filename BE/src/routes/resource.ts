import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { successResponse } from "../utils/api-response-utils.js";
import getResourceName from "../utils/getResourceName.js";
import { dynamicResourceDelete, dynamicResourceInsert, dynamicResourceRead, dynamicResourceUpdate } from "../services/dynamic-resource-operations.js";
import parseQuery from "../utils/parseQuery.js";
import authenticate from "../middlewares/authenticate.js";
import requireAdmin from "../middlewares/requireAdmin.js";

const router = Router();

router.get("/:resource", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const result = await dynamicResourceRead(
      getResourceName(request),
      parseQuery(request),
    );

    const [resource, [countRes]] = result;
    const count = (countRes as { count: number }).count;

    response.header("X-Total-Count", count.toString());
    response.send(successResponse("Fetched resource successfully", resource));
  }
  catch (error) {
    next(error);
  }
});

router.post("/:resource", authenticate, async (request: Request, response: Response, next: NextFunction) => {
  try {
    const result = await dynamicResourceInsert(getResourceName(request), request.body);

    response
      .status(201)
      .send(successResponse("Created resource successfully", result));
  } catch (error) {
    next(error);
  }
});

router.put("/:resource/:id", authenticate, async (request, response, next) => {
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

router.patch("/:resource/:id", authenticate, async (request, response, next) => {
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

router.delete("/:resource/:id", authenticate, requireAdmin, async (request, response, next) => {
  try {
    const deleted = await dynamicResourceDelete(
      getResourceName(request),
      Number(request.params.id),
    );

    response.send(successResponse("Resource deleted successfully", deleted));
  } catch (error) {
    next(error);
  }
});

export default router;
