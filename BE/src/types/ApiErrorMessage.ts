export type FetchErrorMessages = "ERR_RESOURCE_NOT_FOUND";

export type ServerErrorMessages = "ERR_UNKNOWN";

export type ApiErrorMessage =
  | FetchErrorMessages
  | ServerErrorMessages;
