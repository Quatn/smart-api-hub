import db from "../db/client.js";
import { createTableSchema, getTableSchema, inferColumnType, registerTableSchema, updateTableSchemaColumn, type TableRecord } from "../db/schemaRegistry.js";
import { ApiError } from "../lib/errors/ApiError.js";
import type { DynamicDataOperation } from "../types/DynamicDataOperation.js";
import addColumn from "../utils/addColumn.js";
import isUndefinedTableError from "../utils/isUndefinedTableError.js";
import normalizeValue from "../utils/normalizeValue.js";

export const dynamicResourceAccess = async <T>(operation: DynamicDataOperation<T>) => {
  switch (operation.type) {
    case "READ": {
      try {
        // TODO: Add pagination and filtering
        return await db(operation.table).select("*");
      } catch (error) {
        if (isUndefinedTableError(error)) {
          throw new ApiError(
            `Resource "${operation.table}" was not found`,
            404,
            "ERR_RESOURCE_NOT_FOUND",
          );
        }

        throw error;
      }
    }

    case "INSERT": {
      if (
        typeof operation.data !== "object" ||
        operation.data === null ||
        Array.isArray(operation.data)
      ) {
        throw new ApiError(
          "Request body must be an object",
          400,
          "ERR_INVALID_REQUEST_BODY",
        );
      }

      // Check whether the requested table exists, and whether there is a registered schema for it on the global
      // object map.
      const record = operation.data as TableRecord;
      const tableExists = await db.schema.hasTable(operation.table);
      let schemaEntry = getTableSchema(operation.table);

      // If the table does not exist, create it and create a new zod object for it on the global object map.
      if (!tableExists) {
        const { schema, tableColumnTypes } = createTableSchema([record]);

        await db.schema.createTable(operation.table, async (table) => {
          table.increments("id").primary();

          for (const [columnName, columnType] of Object.entries(tableColumnTypes)) {
            addColumn(table, columnName, columnType, operation.table);
          }
        });

        registerTableSchema(operation.table, schema, tableColumnTypes);

        const [created] = await db(operation.table)
          .insert(Object.fromEntries(
            Object.entries(record).map(([key, value]) => [
              key,
              normalizeValue(value),
            ]),
          ))
          .returning("*");

        return created;
      }

      // If the table exists but has no registered Zod schema (maybe it was skipped during migration due to 
      // the fact that the table already existed), get the column information from the database table and 
      // construct a new zod object for the table and register it on the global object map.
      if (!schemaEntry) {
        try {
          const info = await db("information_schema.columns")
            .select(
              "column_name",
              "data_type",
              "character_maximum_length",
              "column_default",
              "is_nullable",
            )
            .where("table_name", operation.table)
            .orderBy("ordinal_position");

          if (info.length < 1) {
            throw new ApiError(
              "Invalid table",
              500,
              "ERR_UNKNOWN",
            );
          }

          throw new ApiError(
            "Zod schema not found, this could be due to the fact the database contains tables that does not exist in the migration. Try using an empty database, this will be fix in the future",
            500,
            "ERR_UNKNOWN",
          );

          // const [created] = await db(operation.table)
          //   .insert(Object.fromEntries(
          //     Object.entries(record).map(([key, value]) => [
          //       key,
          //       normalizeValue(value),
          //     ]),
          //   ))
          //   .returning("*");
          //
          // const { schema, tableColumnTypes } = createTableSchema([record]);
          // registerTableSchema(operation.table, schema, tableColumnTypes);
          //
          // return created;
        } catch {
          // TODO: Catch when the submitted record is not valid and throw a bad request error instead.
          throw new ApiError(
            "Failed to create resource",
            500,
            "ERR_UNKNOWN",
          );
        }
      }

      // At this point, the table exists and has a registered schema. Validate the submitted record using the
      // registered schema. If it fails, throw a bad request error.
      // console.log(schemaEntry.schema);
      const validation = schemaEntry.schema.safeParse(record);

      if (!validation.success) {
        throw new ApiError(
          "Request body does not match the resource schema",
          400,
          "ERR_INVALID_REQUEST_BODY",
        );
      }

      // If the submitted record is valid, first try to use it to identify the type of the columns that are 
      // uninferred. For example, if the first 3 users are inserted with profileImg as null, the type of 
      // profileImg will not be inferred yet, and will be presented as such in the __uninferred_columns__ table.
      // Once a user with a non-null profileImg is inserted, the type will be inferred and the column will be
      // altered on the table to type text, and its entry in the __uninferred_columns__ table will be removed.
      try {
        return await db.transaction(async (trx) => {
          const uninferredColumns = await db("__uninferred_columns__")
            .select("column_name")
            .where("table_name", operation.table);

          for (const [columnName, currentType] of Object.entries(schemaEntry.columnTypes)) {
            if (!uninferredColumns.some(({ column_name }) => column_name === columnName)) {
              continue;
            }

            const value = record[columnName];
            if (value === null || value === undefined) {
              continue;
            }

            const [columnSchema, columnType] = inferColumnType([value]);

            // console.log(columnSchema);

            await trx.schema.alterTable(operation.table, async (table) => {
              // addColumn(table, columnName, columnType, operation.table);
              table.specificType(columnName, columnType).alter();
            });

            await db("__uninferred_columns__").where("table_name", operation.table).delete();

            updateTableSchemaColumn(
              operation.table,
              columnName,
              columnSchema,
              columnType,
            );
          }

          const [created] = await trx(operation.table)
            .insert(Object.fromEntries(
              Object.entries(record).map(([key, value]) => [
                key,
                normalizeValue(value),
              ]),
            ))
            .returning("*");

          return created;
        });
      } catch (error) {
        if (error instanceof ApiError) {
          throw error;
        }

        // console.log(error);

        throw new ApiError(
          "Failed to create resource",
          500,
          "ERR_UNKNOWN",
        );
      }
    }

    case "UPDATE":
      return true
    case "DELETE":
      return true
    default:
      return false
  }
};
