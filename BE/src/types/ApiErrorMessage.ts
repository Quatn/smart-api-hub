export type FetchErrorMessages = "ERR_RESOURCE_NOT_FOUND";

export type ClientErrorMessages =
  | "ERR_INVALID_REQUEST"
  | "ERR_INVALID_RESOURCE"
  | "ERR_INVALID_REQUEST_BODY"
  ;

export type ServerErrorMessages = "ERR_UNKNOWN";

export type ApiErrorMessage =
  | FetchErrorMessages
  | ClientErrorMessages
  | ServerErrorMessages
  ;
