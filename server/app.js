import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import assistantRouter from "./routes/assistant.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS origin blocked"));
    }
  })
);
app.use(express.json({ limit: "64kb" }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api", apiLimiter);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, provider: process.env.LLM_PROVIDER || "mock" });
});

app.use("/api/assistant", assistantRouter);

app.use((error, _req, res, _next) => {
  void _next;
  res.status(500).json({ error: error.message || "Internal server error" });
});

export default app;
