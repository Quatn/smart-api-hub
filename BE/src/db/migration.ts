import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import normalizeValue from "../utils/normalizeValue.js";
import { createTableSchema, registerTableSchema } from "./schemaRegistry.js";
import db from "./client.js";
import addColumn from "../utils/addColumn.js";

export const RESERVED_TABLE_NAMES = ["__uninferred_columns__", "audit_logs"];

type SeedRecord = Record<string, unknown>;
type SeedDatabase = Record<string, SeedRecord[]>;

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

  // Ensure that table __uninferred_columns__ exists to hold columns that is not yet inferred
  const uninferredColumnsRegistryExists = await db.schema.hasTable("__uninferred_columns__");

  if (!uninferredColumnsRegistryExists) {
    await db.schema.createTable("__uninferred_columns__", (table) => {
      table.increments("id").primary();
      table.string("table_name");
      table.string("column_name");
    });
  }

  const auditLogsExists = await db.schema.hasTable("audit_logs");

  if (!auditLogsExists) {
    await db.schema.createTable("audit_logs", (table) => {
      table.increments("id").primary();
      table.integer("user_id").nullable();
      table.string("action", 16).notNullable();
      table.string("resource_name").notNullable();
      table.integer("record_id").nullable();
      table.timestamp("timestamp", { useTz: true }).notNullable().defaultTo(db.fn.now());
    });
  }

  for (const [tableName, records] of Object.entries(seedDatabase)) {
    const { schema, tableColumnTypes } = createTableSchema(records);
    registerTableSchema(tableName, schema, tableColumnTypes);

    const tableExists = await db.schema.hasTable(tableName);

    if (RESERVED_TABLE_NAMES.includes(tableName)) {
      console.log(`"${tableName}" IS A RESERVED TABLE NAME AND WILL BE SKIPPED FOR MIGRATION`);
      continue;
    }

    if (tableExists) {
      console.log(`Table "${tableName}" already exists, skipping migration and seed for the table.`);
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
      table.timestamps(true, true);

      // special case for the "user" table's password column
      if (tableName === "users") {
        table.string("password").nullable();
      }

      for (const columnName of columnNames) {
        if (columnName === "id") {
          continue;
        }

        // special case for the "user" table's password column
        if (tableName === "users" && columnName === "password") {
          continue;
        }

        // const values = records.map((record) => record[columnName]);

        const columnType = tableColumnTypes[columnName];
        if (columnType === undefined) {
          throw new Error(`Column type for ${columnName} is undefined for some reason`);
        }
        addColumn(table, columnName, columnType, tableName);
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
