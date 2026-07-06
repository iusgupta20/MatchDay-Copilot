import { useMemo, useState } from "react";

const sessionCaches = new Map();

function getSessionCache(sessionId) {
  if (!sessionCaches.has(sessionId)) {
    sessionCaches.set(sessionId, new Map());
  }
  return sessionCaches.get(sessionId);
}

function createMessage(from, text, options = {}) {
  return {
    id: `${from}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    from,
    text,
    reasoning: options.reasoning,
    payload: options.payload,
    suggestions: options.suggestions || []
  };
}

export function useAssistant({ role, language, sessionId, accessibilityMode }) {
  const [messages, setMessages] = useState([
    createMessage(
      "assistant",
      "Welcome to MatchDay Copilot. Ask about gates, incidents, facilities, or live operations."
    )
  ]);
  const [loading, setLoading] = useState(false);
  const cache = useMemo(() => getSessionCache(sessionId), [sessionId]);

  const ask = async ({ message, action = "chat", context = {} }) => {
    const cacheKey = JSON.stringify({ role, language, action, message, context, accessibilityMode });
    if (cache.has(cacheKey)) {
      const cached = cache.get(cacheKey);
      setMessages((current) => [
        ...current,
        createMessage("user", message),
        createMessage("assistant", `${cached.reply} (cached)`, {
          reasoning: cached.meta?.why,
          payload: cached.payload,
          suggestions: cached.meta?.suggestions
        })
      ]);
      return cached;
    }

    setLoading(true);
    setMessages((current) => [...current, createMessage("user", message)]);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          language,
          message,
          action,
          sessionId,
          context: {
            ...context,
            accessibilityMode
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Assistant request failed");
      }

      cache.set(cacheKey, data);
      setMessages((current) => [
        ...current,
        createMessage("assistant", data.reply, {
          reasoning: data.meta?.why,
          payload: data.payload,
          suggestions: data.meta?.suggestions
        })
      ]);
      return data;
    } catch (error) {
      setMessages((current) => [
        ...current,
        createMessage("assistant", `I could not complete that request: ${error.message}`)
      ]);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    ask,
    loading,
    messages
  };
}
