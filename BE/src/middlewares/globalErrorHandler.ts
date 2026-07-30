import { type Request, type Response, type NextFunction } from 'express';
import { ApiError } from '../lib/errors/ApiError.js';
import { errorResponse } from '../utils/api-response-utils.js';

export default function globalErrorHandler(req: Request, res: Response, next: NextFunction) {
  try {
    // console.log(req.body);
    next();
  } catch (error) {
    if (error instanceof Error && error.name === 'ApiError') {
      const apiError = error as ApiError;
      res.status(apiError.statusCode).send(errorResponse(apiError.message, apiError.error));
    }
    else {
      res.status(500).send(errorResponse("Internal Server Error", "ERR_UNKNOWN"));
    }
  }
}
