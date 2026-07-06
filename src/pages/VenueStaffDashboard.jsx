import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";

const staffPrompts = [
  "What maintenance tasks should I prioritize now?",
  "Any sustainability anomalies in water or energy usage?",
  "Show facility-related incidents"
];

export default function VenueStaffDashboard({ role, language, sessionId, accessibilityMode }) {
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  const facilityMetrics = [
    { label: "Water variance", value: "+38%", tone: "warn" },
    { label: "Energy variance", value: "+9%", tone: "neutral" },
    { label: "Cleaning queue", value: "5 pending", tone: "warn" },
    { label: "Maintenance response", value: "11 min", tone: "good" }
  ];

  return (
    <section className="dashboard" aria-label="Venue staff dashboard">
      <div className="panel panel-elevated">
        <h2>Venue Facilities Control</h2>
        <p>
          Prioritize maintenance and cleaning actions, with sustainability nudges driven by mock
          facility sensor data.
        </p>

        <div className="metrics-grid" aria-label="Facilities metrics">
          {facilityMetrics.map((metric) => (
            <article className={`metric-card ${metric.tone}`} key={metric.label}>
              <p>{metric.label}</p>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>

        <div className="quick-actions">
          {staffPrompts.map((prompt) => (
            <button key={prompt} onClick={() => ask({ message: prompt })} type="button">
              {prompt}
            </button>
          ))}
          <button
            onClick={() => ask({ message: "Run sustainability anomaly scan", action: "sustainabilityScan" })}
            type="button"
          >
            Run sustainability anomaly scan
          </button>
          <button
            onClick={() =>
              ask({
                message: "Best transport flow for post-match service teams",
                action: "transport",
                context: {
                  gate: "Gate C",
                  accessibilityMode
                }
              })
            }
            type="button"
          >
            Transport flow recommendation
          </button>
        </div>
      </div>

      <div className="panel-stack">
        <section className="panel panel-elevated" aria-label="Maintenance queue">
          <h3>Maintenance queue</h3>
          <ul className="feed-list">
            <li>
              <span>Concourse East valve inspection</span>
              <strong>high</strong>
            </li>
            <li>
              <span>Restroom C2 deep clean cycle</span>
              <strong>medium</strong>
            </li>
            <li>
              <span>Hospitality lounge energy audit</span>
              <strong>medium</strong>
            </li>
          </ul>
        </section>

        <section className="panel panel-elevated" aria-label="Sustainability nudges">
          <h3>Sustainability nudges</h3>
          <ul className="checklist">
            <li>Stagger pressure-wash cycles outside peak windows.</li>
            <li>Reduce HVAC setpoint in low-occupancy corridors.</li>
            <li>Trigger smart irrigation hold for 90 minutes.</li>
          </ul>
        </section>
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
