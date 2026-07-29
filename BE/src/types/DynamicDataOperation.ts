export type OperationType = "READ" | "INSERT" | "UPDATE" | "DELETE";

export type DynamicDataOperation<T> = {
  type: OperationType;
  table: string;
  data: T;
};
