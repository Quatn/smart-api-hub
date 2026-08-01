import { type Request, type Response, type NextFunction } from 'express';
import { ApiError } from '../lib/errors/ApiError.js';
import { errorResponse } from '../utils/api-response-utils.js';
import LogError from '../lib/errors/LogError.js';

export default function globalErrorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof ApiError) {
    return res
      .status(error.statusCode)
      .send(errorResponse(error.message, error.error));
  }

  if (error instanceof LogError) {
    console.error(error);
    return;
  }

  console.error("Unhandled error:", error);

  return res
    .status(500)
    .send(errorResponse("Internal Server Error", "ERR_UNKNOWN"));
}
