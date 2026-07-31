import { z } from "zod";
import type { PostgresColumnType } from "../types/PostgresColumnType.js";

export type TableRecord = Record<string, unknown>;

// In-memory map of schema for each table. Will be populated during migration and extended when a POST
// request creates a new table. Each entry contains a Zod schema and a metadata for table type and to mark
//
// If a field is unable to be inferred during migration (due to every values being null or undefined),
// it will be inferred as z.boolean(), and have its type narrowed down when a POST
// request provides a non-null/non-undefined value.
//
// Database representations of unknown values will be NULL initially and will be updated via SQL once 
// its type is inferred.
//
// The `id` field is excluded from the schemas, but will always be treated as incrementing integers.
export type TableSchemaEntry = {
  schema: z.ZodObject<z.ZodRawShape>;
  columnTypes: Record<string, PostgresColumnType>;
};
const GLOBAL_TABLE_SCHEMA_MAP = new Map<string, TableSchemaEntry>();

// Returns a zod type and a equivalent postgres column type to be used in db migration
export function inferColumnType(
  values: unknown[],
): readonly [z.ZodType, PostgresColumnType] {
  const definedValues = values.filter((value) => value !== null && value !== undefined);

  // Not inferrable
  if (definedValues.length === 0) {
    return [
      z.unknown().nullable().optional(),
      "null"
    ]
  }

  const firstValueType = typeof definedValues[0];
  if (definedValues.some((value) => typeof value !== firstValueType)) {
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
  const valuesByColumn = new Map<string, unknown[]>();

  for (const record of records) {
    for (const [key, value] of Object.entries(record)) {
      // Skip since id will always be understood as incrementing integers
      if (key === "id") {
        continue;
      }

      const values = valuesByColumn.get(key) ?? [];
      values.push(value);
      valuesByColumn.set(key, values);
    }
  }

  for (const [key, values] of valuesByColumn) {
    const [type, columnType] = inferColumnType(values);
    // console.log(key, columnType);
    tableSchema[key] = type;
    tableColumnTypes[key] = columnType;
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
  columnTypes: Record<string, PostgresColumnType>,
): void {
  GLOBAL_TABLE_SCHEMA_MAP.set(tableName, { schema, columnTypes });
}

export function getTableSchema(tableName: string): TableSchemaEntry | undefined {
  return GLOBAL_TABLE_SCHEMA_MAP.get(tableName);
}

export function updateTableSchemaColumn(
  tableName: string,
  columnName: string,
  columnSchema: z.ZodType,
  columnType: PostgresColumnType,
): void {
  const entry = GLOBAL_TABLE_SCHEMA_MAP.get(tableName);

  if (!entry) {
    throw new Error(`No schema registered for table "${tableName}"`);
  }

  const shape = entry.schema.shape;

  GLOBAL_TABLE_SCHEMA_MAP.set(tableName, {
    schema: z.object({
      ...shape,
      [columnName]: columnSchema,
    }).strict(),
    columnTypes: {
      ...entry.columnTypes,
      [columnName]: columnType,
    },
  });
}

