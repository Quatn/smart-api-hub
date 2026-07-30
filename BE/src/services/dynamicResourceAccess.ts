import db from "../db/client.js";
import type { DynamicDataOperation } from "../types/DynamicDataOperation.js";

export const dynamicResourceAccess = async <T>(operation: DynamicDataOperation<T>) => {
  switch (operation.type) {
    case "READ":
      const info = await db.raw(`
select column_name, data_type, character_maximum_length, column_default, is_nullable
from INFORMATION_SCHEMA.COLUMNS
where table_name = '${operation.table}'
order by ordinal_position;
`)

      console.log(operation.table);
      // const info = await db("INFORMATION_SCHEMA.COLUMNS")
      //   .where({ table_name: operation.table })
      //   .orderBy("ordinal_position")
      //   .select("column_name");
      console.log(info);
    // info
    // console.log(info.rows);
    // return info.rows;
    case "INSERT":
      return true
    case "UPDATE":
      return true
    case "DELETE":
      return true
    default:
      return false
  }
};
