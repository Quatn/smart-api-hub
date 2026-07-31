import type { Request } from "express";
import { ApiError } from "../lib/errors/ApiError.js";

export default function getResourceName(request: Request): string {
  const table = request.params.resource;

  if (
    typeof table !== "string" ||
    !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table)
  ) {
    throw new ApiError(
      "Invalid resource name",
      400,
      "ERR_INVALID_RESOURCE",
    );
  }

  return table;
}
