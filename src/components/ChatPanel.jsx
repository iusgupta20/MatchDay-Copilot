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
      <h3>{title}</h3>
      <div className="message-list" aria-live="polite">
        {messages.map((message) => (
          <article className={`message ${message.from}`} key={message.id}>
            <p>{message.text}</p>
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
