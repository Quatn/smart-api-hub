import type { ApiErrorMessage } from "../../types/ApiErrorMessage.js";

export class ApiError extends Error {
  error: ApiErrorMessage;
  statusCode: number;

  constructor(message: string, statusCode: number, error: ApiErrorMessage) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.error = error;
  }
}
