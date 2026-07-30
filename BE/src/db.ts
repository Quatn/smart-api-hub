import knex from "knex";

const host = process.env.DB_HOST;
const port = Number(process.env.DB_PORT ?? 5432);
const user = process.env.DB_USER;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;

if (!host || !port || !user || !password || !database) {
  throw new Error("Missing database configuration");
}

const db = knex({
  client: "pg",
  connection: { host, port, user, password, database },
});

export default db;
