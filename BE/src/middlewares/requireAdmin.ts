import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../lib/errors/ApiError.js";

export default function requireAdmin(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (request.user?.role !== "admin") {
    next(new ApiError("Admin access is required", 403, "ERR_FORBIDDEN"));
    return;
  }

  next();
}
