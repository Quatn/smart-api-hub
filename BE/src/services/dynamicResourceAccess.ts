import type { Request, Response } from "express";
import { checkDynamicSchema } from "../utils/checkDynamicSchema.js";

export const dynamicRead = async (request: Request, response: Response) => {
  const result = await checkDynamicSchema({
    type: "READ",
    table: "books",
    data: request.body
  });

  response.send(result);
}
