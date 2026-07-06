import { useState } from "react";

const roles = ["Fan", "Volunteer", "Organizer", "Venue Staff"];

export default function App() {
  const [role, setRole] = useState("Fan");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("Ask a question to get started.");
  const [loading, setLoading] = useState(false);

  const askAssistant = async (event) => {
    event.preventDefault();
    const prompt = message.trim();
    if (!prompt) {
      return;
    }

    setLoading(true);
    try {
      const apiResponse = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          message: prompt,
          language: "en",
          sessionId: "demo-session"
        })
      });
      const data = await apiResponse.json();
      setResponse(data.reply || "No response available.");
      setMessage("");
    } catch (error) {
      setResponse(`Request failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-shell">
      <header>
        <h1>MatchDay Copilot</h1>
        <p>GenAI-powered operations assistant for FIFA World Cup 2026 venues.</p>
      </header>
      <section className="role-picker" aria-label="Role selection">
        {roles.map((candidate) => (
          <button
            key={candidate}
            className={candidate === role ? "active" : ""}
            onClick={() => setRole(candidate)}
            type="button"
          >
            {candidate}
          </button>
        ))}
      </section>
      <form className="chat-form" onSubmit={askAssistant}>
        <label htmlFor="message">Ask the assistant</label>
        <textarea
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder="How do I get to Gate 12?"
        />
        <button disabled={loading} type="submit">
          {loading ? "Thinking..." : "Send"}
        </button>
      </form>
      <section aria-live="polite" className="response-panel">
        <h2>Assistant response</h2>
        <p>{response}</p>
      </section>
    </main>
  );
}
