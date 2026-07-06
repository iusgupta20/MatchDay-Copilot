import { useState } from "react";
import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";

const quickGuides = [
  "What do I do if a fan needs medical help?",
  "Where is lost and found?",
  "How do I escalate a security concern?"
];

export default function VolunteerDashboard({ role, language, sessionId, accessibilityMode }) {
  const [incidentNote, setIncidentNote] = useState("");
  const [lastIncident, setLastIncident] = useState(null);
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  const submitIncident = async () => {
    if (!incidentNote.trim()) {
      return;
    }
    const result = await ask({ message: incidentNote, action: "logIncident" });
    setLastIncident(result?.payload || null);
    setIncidentNote("");
  };

  return (
    <section className="dashboard" aria-label="Volunteer dashboard">
      <div className="panel">
        <h2>Volunteer Operations</h2>
        <p>Get procedural guidance and turn short notes into structured incident reports in one tap.</p>
        <div className="quick-actions">
          {quickGuides.map((guide) => (
            <button key={guide} onClick={() => ask({ message: guide })} type="button">
              {guide}
            </button>
          ))}
        </div>
      </div>

      <section className="panel" aria-label="Incident logger">
        <h3>One-tap incident logging</h3>
        <textarea
          onChange={(event) => setIncidentNote(event.target.value)}
          placeholder="Example: urgent medical case near Section B, fan fainted"
          rows={3}
          value={incidentNote}
        />
        <button onClick={submitIncident} type="button">
          Expand and log incident
        </button>

        {lastIncident ? (
          <dl className="incident-result">
            <dt>ID</dt>
            <dd>{lastIncident.id}</dd>
            <dt>Type</dt>
            <dd>{lastIncident.type}</dd>
            <dt>Location</dt>
            <dd>{lastIncident.location}</dd>
            <dt>Urgency</dt>
            <dd>{lastIncident.urgency}</dd>
            <dt>Suggested action</dt>
            <dd>{lastIncident.suggestedAction}</dd>
          </dl>
        ) : null}
      </section>

      <ChatPanel
        ariaLabel="Volunteer assistant chat"
        loading={loading}
        messages={messages}
        onSend={(message) => ask({ message })}
        placeholder="Ask operation playbook questions"
        title="Volunteer quick-answer assistant"
      />
    </section>
  );
}
