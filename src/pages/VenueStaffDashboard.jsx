import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";

const staffPrompts = [
  "What maintenance tasks should I prioritize now?",
  "Any sustainability anomalies in water or energy usage?",
  "Show facility-related incidents"
];

export default function VenueStaffDashboard({ role, language, sessionId, accessibilityMode }) {
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  return (
    <section className="dashboard" aria-label="Venue staff dashboard">
      <div className="panel">
        <h2>Venue staff assistant</h2>
        <p>
          Prioritize maintenance and cleaning actions, with sustainability nudges driven by mock
          facility sensor data.
        </p>
        <div className="quick-actions">
          {staffPrompts.map((prompt) => (
            <button key={prompt} onClick={() => ask({ message: prompt })} type="button">
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <ChatPanel
        ariaLabel="Venue staff assistant chat"
        loading={loading}
        messages={messages}
        onSend={(message) => ask({ message })}
        placeholder="Ask about facilities, incidents, and sustainability"
        title="Facility-focused assistant"
      />
    </section>
  );
}
