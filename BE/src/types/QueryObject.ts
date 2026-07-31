export type QueryOrderObject = {
  column: string;
  direction: "asc" | "desc";
}

export type QueryFilterObject = {
  column: string;
  operator: "eq" | "neq" | "lt" | "lte" | "gt" | "gte";
  value: string | number | boolean;
}

export type QueryObject = {
  page?: number;
  limit?: number;
  order?: QueryOrderObject[];
  where?: QueryFilterObject[];
}
