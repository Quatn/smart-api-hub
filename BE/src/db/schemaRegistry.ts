import { z } from "zod";
import type { PostgresColumnType } from "../types/PostgresColumnType.js";

export type TableRecord = Record<string, unknown>;

// In-memory map of schema for each table. Will be populated during migration and extended when a POST
// request creates a new table.
// If a field is unable to be inferred during migration (due to every values being null or undefined),
// it will be inferred as z.unknown().nullable().optional(), and have its type redefined by a POST request
// later.
// Database representations of unknown values will be NULL initially and will be updated via SQL once 
// its type is inferred.
// The `id` field is excluded from the schemas, but will always be treated as incrementing integers.
const GLOBAL_TABLE_SCHEMA_MAP = new Map<string, z.ZodObject<z.ZodRawShape>>();

// Returns a zod type and a equivalent postgres column type to be used in db migration
function inferColumnType(values: unknown[]): readonly [z.ZodType, PostgresColumnType] {
  const definedValues = values.filter((value) => value !== null && value !== undefined);

  // Not inferrable
  if (definedValues.length === 0) {
    return [
      z.unknown().nullable().optional(),
      "null"
    ]
  }

  const firstValueType = typeof definedValues[0];
  if (definedValues.find((value) => typeof value !== firstValueType)) {
    throw new Error("Value types are not consistent");
  }

  switch (firstValueType) {
    case "string":
      return [
        z.string().nullable().optional(),
        "text",
      ]
    case "boolean":
      return [
        z.boolean().nullable().optional(),
        "boolean",
      ]
    case "number":
      return [
        z.number().nullable().optional(),
        "double",
      ]
    // TODO: add support for date, time, timestamp
    default:
      throw new Error("Unexpected type (must be primitive)");
  }
}

export function createTableSchema(records: TableRecord[]) {
  const tableSchema: Record<string, z.ZodType> = {};
  const tableColumnTypes: Record<string, PostgresColumnType> = {};

  for (const record of records) {
    for (const [key, value] of Object.entries(record)) {
      // Skip since id will always be understood as incrementing integers
      if (key === "id") {
        continue;
      }

      // tableSchema[key] = inferColumnType([value]);
      const [type, columnType] = inferColumnType([value]);
      tableSchema[key] = type;
      tableColumnTypes[key] = columnType;
    }
  }

  // Array spread introduces some janks for some reason, using object instead
  return {
    schema: z.object(tableSchema).strict(),
    tableColumnTypes,
  }
}

export function registerTableSchema(
  tableName: string,
  schema: z.ZodObject<z.ZodRawShape>,
): void {
  GLOBAL_TABLE_SCHEMA_MAP.set(tableName, schema);
}

export function getTableSchema(tableName: string) {
  return GLOBAL_TABLE_SCHEMA_MAP.get(tableName);
}
