import db from "../db/client.js";
import { createTableSchema, getTableSchema, inferColumnType, registerTableSchema, updateTableSchemaColumn, type TableRecord } from "../db/schemaRegistry.js";
import { ApiError } from "../lib/errors/ApiError.js";
import type { QueryObject } from "../types/QueryObject.js";
import addColumn from "../utils/addColumn.js";
import isParseQueryError from "../utils/isParseQueryError.js";
import isUndefinedTableError from "../utils/isUndefinedTableError.js";
import normalizeValue from "../utils/normalizeValue.js";

function isTableRecord(value: unknown): value is TableRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeRecord(record: TableRecord): TableRecord {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, normalizeValue(value)]),
  );
}

async function narrowUninferredColumns(
  trx: typeof db,
  tableName: string,
  record: TableRecord,
): Promise<void> {
  const schemaEntry = getTableSchema(tableName);

  if (!schemaEntry) {
    throw new ApiError(
      "Resource schema was not found",
      500,
      "ERR_UNKNOWN",
    );
  }

  const uninferredColumns = await trx("__uninferred_columns__")
    .select("column_name")
    .where("table_name", tableName);

  for (const { column_name: columnName } of uninferredColumns) {
    const value = record[columnName];

    if (value === null || value === undefined) {
      continue;
    }

    const [columnSchema, columnType] = inferColumnType([value]);

    await trx.schema.alterTable(tableName, (table) => {
      table.specificType(columnName, columnType).alter();
    });

    await trx("__uninferred_columns__")
      .where({
        table_name: tableName,
        column_name: columnName,
      })
      .delete();

    updateTableSchemaColumn(
      tableName,
      columnName,
      columnSchema,
      columnType,
    );
  }
}

// TODO: Add pagination and filtering
export async function dynamicResourceRead(tableName: string, query: QueryObject = {}) {
  try {
    const resourceQuery = db(tableName).select("*");
    const countQuery = db(tableName).count();

    if (query.where) {
      for (const filter of query.where) {
        const { column, operator, value } = filter;

        switch (operator) {
          case "eq":
            resourceQuery.where(column, value);
            countQuery.where(column, value);
            break;
          case "ne":
            resourceQuery.whereNot(column, value);
            countQuery.whereNot(column, value);
            break;
          case "lt":
            resourceQuery.where(column, "<", value);
            countQuery.where(column, "<", value);
            break;
          case "lte":
            resourceQuery.where(column, "<=", value);
            countQuery.where(column, "<=", value);
            break;
          case "gt":
            resourceQuery.where(column, ">", value);
            countQuery.where(column, ">", value);
            break;
          case "gte":
            resourceQuery.where(column, ">=", value);
            countQuery.where(column, ">=", value);
          case "like":
            resourceQuery.where(column, "like", `%${value}%`);
            countQuery.where(column, "like", `%${value}%`);
            break;
        }
      }
    }

    if (query.order) {
      for (const { column, direction } of query.order) {
        resourceQuery.orderBy(column, direction);
      }
    }

    if (query.page !== undefined || query.limit !== undefined) {
      const page = Math.max(query.page ?? 1, 1);
      const limit = Math.max(query.limit ?? 10, 1);

      resourceQuery.limit(limit).offset((page - 1) * limit);
    }

    return Promise.all([resourceQuery, countQuery]);
  } catch (error) {
    if (isParseQueryError(error)) {
      throw new ApiError(
        "Invalid query",
        400,
        "ERR_INVALID_REQUEST_BODY",
      );
    }

    if (isUndefinedTableError(error)) {
      throw new ApiError(
        `Resource "${tableName}" was not found`,
        404,
        "ERR_RESOURCE_NOT_FOUND",
      );
    }

    throw error;
  }
}

export async function dynamicResourceInsert(tableName: string, data: TableRecord) {
  if (
    typeof data !== "object" ||
    data === null ||
    Array.isArray(data)
  ) {
    throw new ApiError(
      "Request body must be an object",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  // === NORMAL CASE 1: POST TO A NON-EXISTING TABLE ===
  // Check whether the requested table exists, and whether there is a registered schema for it on the global
  // object map.
  const record = data as TableRecord;
  const tableExists = await db.schema.hasTable(tableName);
  let schemaEntry = getTableSchema(tableName);

  // If the table does not exist, create it and create a new zod object for it on the global object map.
  if (!tableExists) {
    const { schema, tableColumnTypes } = createTableSchema([record]);

    await db.schema.createTable(tableName, async (table) => {
      table.increments("id").primary();

      for (const [columnName, columnType] of Object.entries(tableColumnTypes)) {
        addColumn(table, columnName, columnType, tableName);
      }
    });

    registerTableSchema(tableName, schema, tableColumnTypes);

    const [created] = await db(tableName)
      .insert(Object.fromEntries(
        Object.entries(record).map(([key, value]) => [
          key,
          normalizeValue(value),
        ]),
      ))
      .returning("*");

    return created;
  }


  // === SPECIAL CASE: POST TO AN EXISTING TABLE, BUT THERE IS NO REGISTERED SCHEMA FOR IT ===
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
        .where("table_name", tableName)
        .orderBy("ordinal_position");

      if (info.length < 1) {
        throw new ApiError(
          "Invalid table",
          500,
          "ERR_UNKNOWN",
        );
      }

      throw new ApiError(
        "Zod schema not found, this could be due to the fact the database contains tables that does not exist in the migration. Try using an empty database, this will be fixed in the future",
        500,
        "ERR_UNKNOWN",
      );

      // const [created] = await db(tableName)
      //   .insert(Object.fromEntries(
      //     Object.entries(record).map(([key, value]) => [
      //       key,
      //       normalizeValue(value),
      //     ]),
      //   ))
      //   .returning("*");
      //
      // const { schema, tableColumnTypes } = createTableSchema([record]);
      // registerTableSchema(tableName, schema, tableColumnTypes);
      //
      // return created;
    } catch (e) {
      // TODO: Catch when the submitted record is not valid and throw a bad request error instead.
      console.error("Failed to create resource: ", e);
      throw new ApiError(
        "Failed to create resource",
        500,
        "ERR_UNKNOWN",
      );
    }
  }


  // === NORMAL CASE 2: POST TO AN EXISTING TABLE ===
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
      await narrowUninferredColumns(trx, tableName, record);

      const [created] = await trx(tableName)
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

export async function dynamicResourceUpdate<T>(
  tableName: string,
  id: number,
  data: T,
  isPatch: boolean,
) {
  if (
    typeof data !== "object" ||
    data === null ||
    Array.isArray(data)
  ) {
    throw new ApiError(
      "Invalid update request",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  const { id: requestId, ...record } = data as unknown as { id?: number };

  // Don't allow the id to be updated for now
  if (requestId !== undefined && requestId !== id) {
    throw new ApiError(
      "Not allowed",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(
      "Invalid resource id",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  if (!isTableRecord(record)) {
    throw new ApiError(
      "Request body must be an object",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  if (isPatch && Object.keys(record).length === 0) {
    throw new ApiError(
      "Request body must not be empty",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  const tableExists = await db.schema.hasTable(tableName);
  if (!tableExists) {
    throw new ApiError(
      `Resource "${tableName}" was not found`,
      404,
      "ERR_RESOURCE_NOT_FOUND",
    );
  }

  const schemaEntry = getTableSchema(tableName);
  if (!schemaEntry) {
    throw new ApiError(
      "Zod schema not found for this resource",
      500,
      "ERR_UNKNOWN",
    );
  }

  const existing = await db(tableName).where({ id }).first();
  if (!existing) {
    throw new ApiError(
      `Resource "${tableName}" with id "${id}" was not found`,
      404,
      "ERR_RESOURCE_NOT_FOUND",
    );
  }

  const validationSchema = isPatch
    ? schemaEntry.schema.partial()
    : schemaEntry.schema;
  const validation = validationSchema.safeParse(record);

  if (!validation.success) {
    throw new ApiError(
      "Request body does not match the resource schema",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  const valuesToUpdate = isPatch
    ? validation.data
    : Object.fromEntries(
      Object.keys(schemaEntry.schema.shape).map((columnName) => [
        columnName,
        validation.data[columnName],
      ]),
    );

  try {
    return await db.transaction(async (trx) => {
      await narrowUninferredColumns(trx, tableName, valuesToUpdate);

      const [updated] = await trx(tableName)
        .where({ id })
        .update({
          ...normalizeRecord(valuesToUpdate),
          updated_at: new Date()
        })
        .returning("*");

      return updated;
    });
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      "Failed to update resource",
      500,
      "ERR_UNKNOWN",
    );
  }
}

export async function dynamicResourceDelete(
  tableName: string,
  id: number,
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(
      "Invalid resource id",
      400,
      "ERR_INVALID_REQUEST_BODY",
    );
  }

  const tableExists = await db.schema.hasTable(tableName);
  if (!tableExists) {
    throw new ApiError(
      `Resource "${tableName}" was not found`,
      404,
      "ERR_RESOURCE_NOT_FOUND",
    );
  }

  const [deleted] = await db(tableName)
    .where({ id })
    .delete()
    .returning("*");

  if (!deleted) {
    throw new ApiError(
      `Resource "${tableName}" with id "${id}" was not found`,
      404,
      "ERR_RESOURCE_NOT_FOUND",
    );
  }

  return deleted;
}
