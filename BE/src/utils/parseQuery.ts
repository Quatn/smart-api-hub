import type { QueryFilterObject, QueryObject, QueryOrderObject } from "../types/QueryObject.js";
import type { Request } from "express";

export default function parseQuery(request: Request): QueryObject {
  const page = Number(request.query._page);
  const limit = Number(request.query._limit);
  const order: QueryOrderObject[] = [];
  const where: QueryFilterObject[] = [];

  const sortColumns = request.query._sort;
  const sortDirections = request.query._order;

  if (typeof sortColumns === "string") {
    const columns = sortColumns.split(",");
    const directions = typeof sortDirections === "string"
      ? sortDirections.split(",")
      : [];

    for (const [index, column] of columns.entries()) {
      const direction = directions[index]?.toLowerCase();

      if (
        column &&
        (direction === "asc" || direction === "desc")
      ) {
        order.push({ column, direction });
      }
    }
  }

  for (const [column, rawValue] of Object.entries(request.query)) {
    if (column.startsWith("_") || typeof rawValue !== "string") {
      continue;
    }

    where.push({
      column,
      operator: "eq",
      value: rawValue,
    });
  }

  return {
    ...(Number.isInteger(page) && page > 0 ? { page } : {}),
    ...(Number.isInteger(limit) && limit > 0 ? { limit } : {}),
    ...(order.length > 0 ? { order } : {}),
    ...(where.length > 0 ? { where } : {}),
  };
}
