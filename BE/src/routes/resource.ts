import { Router } from "express";
import type { Request, Response } from "express";
import { dynamicResourceAccess } from "../services/dynamicResourceAccess.js";
import { successResponse } from "../utils/api-response-utils.js";
import { getTableSchema } from "../db/schemaRegistry.js";

const router = Router();

router.get("/:resource", async (request: Request, response: Response) => {
  const result = await dynamicResourceAccess({
    type: "READ",
    table: "books",
    data: request.body
  });

  response.send(successResponse("Fetched resource successfully", result));
});

router.post("/:resource", async (request: Request, response: Response) => {
  // const result = await dynamicResourceAccess({
  //   type: "INSERT",
  //   table: "books",
  //   data: request.body
  // });

  const form = request.body;

  const validator = getTableSchema("users");
  console.log(validator);

  if (!validator) {
    // TODO: Add new table
  }
  else {
    const result = validator.safeParse(form);
    console.log(result);
  }

  response.send(successResponse("Created resource successfully", "no res"));
});

export default router;
