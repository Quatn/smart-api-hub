import { Client } from "pg";

const dbport = parseInt(process.env.DB_PORT || "5432");
const dbconfig = {
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: dbport,
};

// console.log(process.env.DB_PASSWORD)
// console.log(dbconfig)

const dbclient = await new Client(dbconfig).connect()

export default dbclient
