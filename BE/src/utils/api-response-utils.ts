import type { ApiErrorMessage } from "../types/ApiErrorMessage.js";
import type { ApiResponse } from "../types/ApiResponse.js";

export const successResponse = <T>(message: string, data: T): ApiResponse<T> => {
  return {
    success: true,
    message,
    data,
  }
}

export const errorResponse = (message: string, error: ApiErrorMessage): ApiResponse<null> => {
  return {
    success: false,
    message,
    error,
  }
}
