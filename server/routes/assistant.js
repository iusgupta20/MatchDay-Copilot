import express from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { buildPrompt } from "../services/promptBuilder.js";
import { runAssistant } from "../services/llm.js";
import { sanitizeContext, sanitizeInput } from "../utils/validation.js";

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false
});

const assistantSchema = z.object({
  role: z.enum(["Fan", "Volunteer", "Organizer", "Venue Staff"]),
  message: z.string().min(1).max(500),
  language: z.enum(["en", "es", "fr", "ar"]).default("en"),
  sessionId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/).default("anonymous"),
  action: z.string().max(50).optional(),
  context: z.record(z.any()).optional()
});

router.post("/", limiter, async (req, res, next) => {
  try {
    const parsed = assistantSchema.parse({
      ...req.body,
      message: sanitizeInput(req.body?.message),
      sessionId: sanitizeInput(req.body?.sessionId || "anonymous"),
      context: sanitizeContext(req.body?.context)
    });
    const prompt = buildPrompt(parsed);
    const reply = await runAssistant({ ...parsed, prompt });
    res.json(reply);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: "Invalid request", details: error.flatten() });
      return;
    }
    next(error);
  }
});

export default router;
