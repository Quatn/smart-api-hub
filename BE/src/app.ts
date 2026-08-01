import express from "express";
import bodyParser from "body-parser";
import authRouter from "./routes/auth.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import indexRouter from "./routes/index.js";
import resourceRouter from "./routes/resource.js";
import swaggerDocument from "./config/swagger.js";
import swaggerUi from "swagger-ui-express";

const app = express();

app.use(bodyParser.json());

app.get("/api-docs.json", (_request, response) => {
  response.json(swaggerDocument);
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use(indexRouter);
app.use("/auth", authRouter);
app.use(resourceRouter);

app.use(globalErrorHandler);

export default app;
