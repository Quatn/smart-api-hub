import type { Request, Response } from "express";
import db from "../db.js";

export const healthCheck = (request: Request, response: Response) => {
  db.query("SELECT 1+1 AS result", (err, res) => {
    if (err) {
      console.error(err);
      response.status(500).send("Internal Server Error");
    } else {
      response.send("HEALTHY");
    }
  });
};
