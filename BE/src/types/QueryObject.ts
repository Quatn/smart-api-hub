export type QueryOrderObject = {
  column: string;
  direction: "asc" | "desc";
}

export type FilterOperator = "eq" | "ne" | "lt" | "lte" | "gt" | "gte" | "like";

export type QueryFilterObject = {
  column: string;
  operator: FilterOperator;
  value: string | number | boolean;
}

export type QueryObject = {
  page?: number;
  limit?: number;
  order?: QueryOrderObject[];
  where?: QueryFilterObject[];
}
