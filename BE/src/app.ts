import express from "express";
import bodyParser from "body-parser";
import authRouter from "./routes/auth.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import indexRouter from "./routes/index.js";
import resourceRouter from "./routes/resource.js";

const app = express();

app.use(bodyParser.json());

app.use(indexRouter);
app.use("/auth", authRouter);
app.use(resourceRouter);

app.use(globalErrorHandler);

export default app;
