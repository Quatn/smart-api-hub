import db from "../db.js";
import type { DynamicDataOperation } from "../types/DynamicDataOperation.js"

export const checkDynamicSchema = async <T>(operation: DynamicDataOperation<T>) => {
  switch (operation.type) {
    case "READ":
      const info = await db.query(`
select column_name, data_type, character_maximum_length, column_default, is_nullable
from INFORMATION_SCHEMA.COLUMNS
where table_name = '${operation.table}'
order by ordinal_position;
`)
      console.log(info.rows);
      return info.rows;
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
