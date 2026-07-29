import express from "express";
import indexRouter from "./routes/index.js";
import resourceRouter from "./routes/resource.js";

const app = express();

app.use(indexRouter)
app.use(resourceRouter)

app.listen(8080, () => {
  console.log("Server running at http://localhost:8080");
});

// app.get("/:table", async (request, response) => {
//   const table = request.params.table
//
//   try {
//     const result = await dbclient.query(`SELECT * FROM ${table}`)
//     response.send(result.rows)
//   } catch (error) {
//     response.status(400).send(error)
//   }
// });
