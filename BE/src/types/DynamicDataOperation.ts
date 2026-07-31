export type OperationType = "READ" | "INSERT" | "UPDATE" | "REPLACE" | "DELETE";

export type DynamicDataOperation<T> = {
  type: OperationType;
  table: string;
  data: T;
};
