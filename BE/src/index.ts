import express from "express";
import dbclient from "./db.js";

const app = express();

app.get("/:table", async (request, response) => {
  const table = request.params.table

  try {
    const result = await dbclient.query(`SELECT * FROM ${table}`)
    response.send(result.rows)
  } catch (error) {
    response.status(400).send(error)
  }
});

app.get("/", (request, response) => {
  response.send("Hello, World!");
});

app.listen(8080, () => {
  console.log("Server running at http://localhost:8080");
});
