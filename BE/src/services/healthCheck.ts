import db from "../db/client.js";

export const healthCheck = async () => {
  try {
    const result = await db.raw("SELECT 1+1 AS result");
    if (result.rows[0].result === 2) {
      return true;
    } else {
      return false;
    }
  }
  catch {
    return false;
  }
};
