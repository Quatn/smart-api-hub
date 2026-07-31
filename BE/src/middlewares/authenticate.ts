import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken, type AuthenticatedUser } from "../lib/auth.js";
import { ApiError } from "../lib/errors/ApiError.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export default function authenticate(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const authorization = request.header("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    next(new ApiError("Authentication is required", 401, "ERR_UNAUTHORIZED"));
    return;
  }

  try {
    request.user = verifyAccessToken(authorization.slice("Bearer ".length));
    next();
  } catch {
    next(new ApiError("Invalid or expired access token", 401, "ERR_UNAUTHORIZED"));
  }
}
