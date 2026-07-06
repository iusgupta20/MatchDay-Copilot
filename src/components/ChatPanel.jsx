import { useState } from "react";
import { useDebouncedValue } from "../hooks/useDebouncedValue";

export function ChatPanel({
  title,
  placeholder,
  loading,
  messages,
  onSend,
  submitLabel = "Send",
  ariaLabel = "Assistant chat"
}) {
  const [draft, setDraft] = useState("");
  const debouncedDraft = useDebouncedValue(draft, 250);
  const inputId = `${ariaLabel.toLowerCase().replace(/\s+/g, "-")}-input`;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const message = debouncedDraft.trim();
    if (!message) {
      return;
    }
    await onSend(message);
    setDraft("");
  };

  return (
    <section className="panel chat-panel" aria-label={ariaLabel}>
      <header className="chat-header">
        <h3>{title}</h3>
        <span className="chat-state">{loading ? "AI analyzing..." : "AI ready"}</span>
      </header>
      <div className="message-list" aria-live="polite">
        {messages.map((message) => (
          <article className={`message ${message.from}`} key={message.id}>
            <p>{message.text}</p>
            {message.from === "assistant" && message.reasoning ? (
              <details className="why-block">
                <summary>Why this recommendation?</summary>
                <p>{message.reasoning}</p>
              </details>
            ) : null}
            {message.from === "assistant" && message.suggestions?.length ? (
              <div className="suggestion-row" aria-label="Suggested follow-up questions">
                {message.suggestions.map((suggestion) => (
                  <button
                    className="suggestion-chip"
                    disabled={loading}
                    key={suggestion}
                    onClick={() => onSend(suggestion)}
                    type="button"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="sr-only">
          Type your question
        </label>
        <textarea
          id={inputId}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
          rows={3}
          value={draft}
        />
        <button disabled={loading || !debouncedDraft.trim()} type="submit">
          {loading ? "Thinking..." : submitLabel}
        </button>
      </form>
    </section>
  );
}
