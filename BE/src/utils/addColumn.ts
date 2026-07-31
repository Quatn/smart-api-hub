import db from "../db/client.js";
import type { PostgresColumnType } from "../types/PostgresColumnType.js";

// Despite being an async function, most of the time it will be called in a createTable call, so it should not
// be awaited.
export default async function addColumn(
  table: Parameters<Parameters<typeof db.schema.createTable>[1]>[0],
  name: string,
  type: PostgresColumnType,
  tableName: string,
) {
  switch (type) {
    case "boolean":
      table.boolean(name);
      break;
    case "integer":
      table.integer(name);
      break;
    case "double":
      table.double(name);
      break;
    case "timestamp":
      table.timestamp(name, { useTz: true });
      break;
    case "jsonb":
      table.jsonb(name);
      break;
    case "text":
      table.text(name);
      break;
    case "null":
      // Placeholder for unknown types
      table.boolean(name);
      try {
        await db("__uninferred_columns__").insert({
          table_name: tableName,
          column_name: name,
        });
      }
      catch {
        throw new Error("Failed to register to __uninferred_columns__ table, ensure that a prior operation created the table.");
      }
      break;
  }
}
