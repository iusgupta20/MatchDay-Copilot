import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";
import { useState } from "react";

export default function OrganizerDashboard({ role, language, sessionId, accessibilityMode }) {
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });
  const [forecast, setForecast] = useState(null);

  const commandKpis = [
    { label: "Gate C pressure", value: "92%", tone: "warn" },
    { label: "Medical incidents", value: "2 in 10 min", tone: "warn" },
    { label: "Volunteer reserve", value: "+6 available", tone: "good" },
    { label: "Overflow routes", value: "Gate D ready", tone: "good" }
  ];

  return (
    <section className="dashboard" aria-label="Organizer dashboard">
      <div className="panel panel-elevated">
        <h2>Live Operations Command Center</h2>
        <p>
          AI-generated summaries combine crowd density and incidents to recommend immediate action.
        </p>

        <div className="metrics-grid" aria-label="Organizer command metrics">
          {commandKpis.map((kpi) => (
            <article className={`metric-card ${kpi.tone}`} key={kpi.label}>
              <p>{kpi.label}</p>
              <strong>{kpi.value}</strong>
            </article>
          ))}
        </div>

        <div className="quick-actions">
          <button onClick={() => ask({ message: "Generate live ops summary", action: "summary" })} type="button">
            Refresh running summary
          </button>
          <button
            onClick={async () => {
              const result = await ask({
                message: "Predict congestion at Gate C",
                action: "predictCongestion",
                context: { gate: "Gate C" }
              });
              setForecast(result?.payload || null);
            }}
            type="button"
          >
            Predict gate congestion
          </button>
          <button onClick={() => ask({ message: "What are the top risks right now?" })} type="button">
            Assess top risks
          </button>
          <button onClick={() => ask({ message: "Where should I redeploy volunteers now?" })} type="button">
            Suggest redeployment
          </button>
          <button
            onClick={() =>
              ask({
                message: "Best transport routing for post-match dispersal",
                action: "transport",
                context: { gate: "Gate C", accessibilityMode }
              })
            }
            type="button"
          >
            Transport recommendation
          </button>
        </div>
      </div>

      <div className="panel-stack">
        <section className="panel panel-elevated" aria-label="Live incident feed">
          <h3>Live incident feed</h3>
          <ul className="feed-list">
            <li>
              <span>INC-0042 Medical near Section B</span>
              <strong>2m ago</strong>
            </li>
            <li>
              <span>INC-0041 Facilities at Restroom C2</span>
              <strong>7m ago</strong>
            </li>
            <li>
              <span>INC-0040 Queue overflow at Gate C</span>
              <strong>11m ago</strong>
            </li>
          </ul>
        </section>

        <section className="panel panel-elevated" aria-label="Recommended actions">
          <h3>Recommended actions</h3>
          <ul className="checklist">
            <li>Open overflow lane at Gate D for 20 minutes.</li>
            <li>Move 2 volunteers from Zone A to Section B.</li>
            <li>Push fan notification for alternate entrance routes.</li>
          </ul>
          {forecast ? (
            <div className="forecast-card" aria-label="Predictive congestion result">
              <p>Forecasted gate: {forecast.gate}</p>
              <p>Current load: {forecast.currentPct}%</p>
              <p>12-min projection: {forecast.projected12MinPct}%</p>
              <p>Estimated time to saturation: {forecast.minutesToFull} min</p>
            </div>
          ) : null}
        </section>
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
