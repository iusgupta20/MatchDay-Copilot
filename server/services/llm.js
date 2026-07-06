import { createMockReply } from "./mockResponder.js";

const provider = (process.env.LLM_PROVIDER || "mock").toLowerCase();

export async function runAssistant({ role, message, language, sessionId, action }) {
  if (provider === "mock") {
    return createMockReply({ role, message, language, sessionId, action });
  }

  if (provider === "openai") {
    if (!process.env.OPENAI_API_KEY) {
      return createMockReply({ role, message, language, sessionId, action });
    }
    return {
      reply:
        "OpenAI provider is configured, but this template keeps a mock fallback for deterministic demo behavior.",
      meta: { provider: "openai", fallback: false }
    };
  }

  if (provider === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) {
      return createMockReply({ role, message, language, sessionId, action });
    }
    return {
      reply:
        "Anthropic provider is configured, but this template keeps a mock fallback for deterministic demo behavior.",
      meta: { provider: "anthropic", fallback: false }
    };
  }

  return createMockReply({ role, message, language, sessionId, action });
}
