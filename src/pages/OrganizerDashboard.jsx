import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";

export default function OrganizerDashboard({ role, language, sessionId, accessibilityMode }) {
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  return (
    <section className="dashboard" aria-label="Organizer dashboard">
      <div className="panel">
        <h2>Live operations dashboard</h2>
        <p>
          AI-generated situational summaries based on incident signals and gate crowd density. Use
          this pane for real-time staffing and routing decisions.
        </p>
        <button onClick={() => ask({ message: "Generate live ops summary", action: "summary" })} type="button">
          Refresh running summary
        </button>
      </div>

      <ChatPanel
        ariaLabel="Organizer assistant chat"
        loading={loading}
        messages={messages}
        onSend={(message) => ask({ message })}
        placeholder="Ask anything about current operations"
        title="Ask operations assistant"
      />
    </section>
  );
}
