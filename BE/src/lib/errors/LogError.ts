export default class LogError extends Error {
  resource_name: string;
  record_id: number | null;
  action: string;
  user_id: number;

  constructor(message: string, resource_name: string, record_id: number | null, action: string, user_id: number) {
    super(message);
    this.name = "LogError";
    this.resource_name = resource_name;
    this.record_id = record_id;
    this.action = action;
    this.user_id = user_id;
  }
}
