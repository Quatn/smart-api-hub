import type { ApiErrorMessage } from "./ApiErrorMessage.js";

export type ApiResponse<T> =
  | { success: true; message: string, data: T }
  | { success: false; message: string, error: ApiErrorMessage };
