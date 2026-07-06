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
  const [taskQueue, setTaskQueue] = useState([]);
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  const shiftCards = [
    { title: "Medical responders", value: "12 active", tone: "good" },
    { title: "Queue assistants", value: "18 active", tone: "neutral" },
    { title: "Priority alerts", value: "2 high", tone: "warn" }
  ];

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
      <div className="panel panel-elevated">
        <h2>Volunteer Operations Hub</h2>
        <p>Use live playbooks, escalation prompts, and one-tap incident structuring.</p>

        <div className="metrics-grid volunteer-metrics" aria-label="Volunteer shift metrics">
          {shiftCards.map((card) => (
            <article className={`metric-card ${card.tone}`} key={card.title}>
              <p>{card.title}</p>
              <strong>{card.value}</strong>
            </article>
          ))}
        </div>

        <div className="quick-actions">
          {quickGuides.map((guide) => (
            <button key={guide} onClick={() => ask({ message: guide })} type="button">
              {guide}
            </button>
          ))}
          <button
            onClick={async () => {
              const result = await ask({
                message: "Generate my prioritized volunteer tasks",
                action: "volunteerQueue"
              });
              setTaskQueue(result?.payload || []);
            }}
            type="button"
          >
            Build AI-prioritized queue
          </button>
        </div>
      </div>

      <div className="panel-stack">
        <section className="panel panel-elevated" aria-label="Incident logger">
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

        <aside className="panel panel-elevated" aria-label="Escalation guide">
          <h3>Escalation ladder</h3>
          <ul className="feed-list">
            <li>
              <span>Medical emergency</span>
              <strong>Code Med</strong>
            </li>
            <li>
              <span>Security issue</span>
              <strong>Code Shield</strong>
            </li>
            <li>
              <span>Facilities hazard</span>
              <strong>Code Clean</strong>
            </li>
          </ul>

          {taskQueue.length > 0 ? (
            <div className="queue-wrap" aria-label="AI prioritized queue">
              <h4>AI-prioritized queue</h4>
              <ul className="queue-list">
                {taskQueue.map((task) => (
                  <li key={`${task.rank}-${task.task}`}>
                    <p>
                      {task.rank}. [{task.priority}] {task.task}
                    </p>
                    <small>{task.reason}</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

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
