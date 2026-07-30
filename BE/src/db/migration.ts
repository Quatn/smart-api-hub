import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import normalizeValue from "../utils/normalizeValue.js";
import { createTableSchema, registerTableSchema } from "./schemaRegistry.js";
import type { PostgresColumnType } from "../types/PostgresColumnType.js";
import db from "./client.js";

type SeedRecord = Record<string, unknown>;
type SeedDatabase = Record<string, SeedRecord[]>;

function addColumn(
  table: Parameters<Parameters<typeof db.schema.createTable>[1]>[0],
  name: string,
  type: PostgresColumnType,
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
  }
}

// Try to load schema.json first, then db.json, then, try them in dist/ folder, then throw an error none exists
async function loadMigrationFile(): Promise<string> {
  const pathsToTry = [
    resolve(process.cwd(), "schema.json"),
    resolve(process.cwd(), "db.json"),
    resolve(process.cwd(), "dist", "schema.json"),
    resolve(process.cwd(), "dist", "db.json"),
  ];

  for (const path of pathsToTry) {
    try {
      console.log(`Trying ${path}`);
      return await readFile(path, "utf8");
    } catch {
      console.log("Not found");
    }
  }

  throw new Error("No matching migration file found");
}

async function loadSeedDatabase(): Promise<SeedDatabase> {
  const content: string = await loadMigrationFile();
  const data: unknown = JSON.parse(content);

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("schema.json or db.json must contain an object with array-based collections");
  }

  for (const [tableName, records] of Object.entries(data)) {
    if (!Array.isArray(records)) {
      throw new Error(`Field "${tableName}" in db.json must be an array`);
    }
  }

  return data as SeedDatabase;
}

export async function migrateSchema(): Promise<void> {
  const seedDatabase = await loadSeedDatabase();

  for (const [tableName, records] of Object.entries(seedDatabase)) {
    const { schema, tableColumnTypes } = createTableSchema(records);
    registerTableSchema(tableName, schema);

    const tableExists = await db.schema.hasTable(tableName);

    if (tableExists) {
      console.log(`Table "${tableName}" already exists; skipping migration and seed.`);
      continue;
    }

    const columnNames = [
      ...new Set(records.flatMap((record) => Object.keys(record))),
    ];

    await db.schema.createTable(tableName, (table) => {
      // const hasNumericId = records.some(
      //   (record) =>
      //     typeof record.id === "number" && Number.isInteger(record.id),
      // );
      //
      // if (hasNumericId) {
      //   table.integer("id").primary();
      // }
      // else {
      //   table.increments("id").primary();
      // }

      table.increments("id").primary();

      for (const columnName of columnNames) {
        if (columnName === "id") {
          continue;
        }

        // const values = records.map((record) => record[columnName]);

        const columnType = tableColumnTypes[columnName];
        if (columnType === undefined) {
          throw new Error(`Column type for ${columnName} is undefined for some reason`);
        }
        addColumn(table, columnName, columnType);
      }
    });

    if (records.length > 0) {
      const rows = records.map((record) => {
        const row: SeedRecord = {};

        for (const [key, value] of Object.entries(record)) {
          row[key] = normalizeValue(value);
        }

        return row;
      });

      await db(tableName).insert(rows);
    }

    console.log(`Created and seeded table "${tableName}".`);
  }
}
