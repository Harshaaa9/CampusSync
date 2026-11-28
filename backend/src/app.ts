import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { ZodError } from "zod";
import { aiRouter } from "./ai.js";
import { config } from "./config.js";
import { ApiError } from "./errors.js";
import { studentDataRouter } from "./student-data.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: config.appOrigin }));
app.use(express.json({ limit: "24kb" }));

const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", application: "CampusSync API" });
});

app.use("/api/ai", apiLimiter, aiRouter);
app.use("/api/me", apiLimiter, studentDataRouter);

app.use((_request, response) => {
  response.status(404).json({ error: "API route not found." });
});

const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  if (error instanceof ZodError) {
    response
      .status(400)
      .json({ error: "Invalid request.", issues: error.issues });
    return;
  }
  if (error instanceof ApiError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400 &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    response
      .status(400)
      .json({ error: "Request body must contain valid JSON." });
    return;
  }
  console.error("Unhandled API error:", error);
  response.status(500).json({ error: "The request could not be completed." });
};

app.use(errorHandler);
