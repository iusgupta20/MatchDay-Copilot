import { useState } from "react";
import { ChatPanel } from "../components/ChatPanel";
import { useAssistant } from "../hooks/useAssistant";

const fanPrompts = {
  en: ["How do I get to Gate 12?", "Where is the nearest accessible restroom?", "Is Gate C crowded?"],
  es: ["¿Cómo llego a la Puerta 12?", "¿Dónde está el baño accesible más cercano?", "¿La Puerta C está llena?"],
  fr: ["Comment aller à la porte 12 ?", "Où sont les toilettes accessibles les plus proches ?", "La porte C est-elle bondée ?"],
  ar: ["كيف أصل إلى البوابة 12؟", "أين أقرب دورة مياه مهيأة؟", "هل البوابة C مزدحمة؟"]
};

export default function FanDashboard({ role, language, sessionId, accessibilityMode, guestProfile }) {
  const [seatZone, setSeatZone] = useState("A");
  const [stepFreeOnly, setStepFreeOnly] = useState(false);
  const [lostItemNote, setLostItemNote] = useState("");
  const { ask, loading, messages } = useAssistant({ role, language, sessionId, accessibilityMode });

  const fanKpis = [
    { label: "Gate C density", value: "92%", tone: "warn" },
    { label: "Recommended gate", value: "Gate D", tone: "good" },
    { label: "Transit next arrival", value: "4 min", tone: "good" },
    { label: "Accessible routes", value: "3 open", tone: "neutral" }
  ];

  const requestRoute = async () => {
    await ask({
      message: `Plan my route to seating zone ${seatZone}`,
      action: "route",
      context: {
        seatZone,
        stepFreeOnly,
        origin: guestProfile ? { lat: guestProfile.lat, lng: guestProfile.lng } : undefined
      }
    });
  };

  const requestTransportation = async () => {
    await ask({
      message: "What is the fastest way out of the stadium and which parking lot has space?",
      action: "transport",
      context: {
        gate: `Gate ${seatZone}`,
        stepFreeOnly,
        accessibilityMode,
        origin: guestProfile ? { lat: guestProfile.lat, lng: guestProfile.lng } : undefined
      }
    });
  };

  const requestBrief = async () => {
    await ask({
      message: "Give me a personalized pre-match brief",
      action: "preMatchBrief",
      context: {
        seatZone,
        stepFreeOnly
      }
    });
  };

  const requestReassurance = async () => {
    await ask({
      message: "Any nearby incident updates?",
      action: "reassurance",
      context: {
        seatZone
      }
    });
  };

  const runLostItemMatch = async () => {
    if (!lostItemNote.trim()) {
      return;
    }
    await ask({
      message: lostItemNote,
      action: "lostItemMatch"
    });
    setLostItemNote("");
  };

  return (
    <section className="dashboard fan-dashboard" aria-label="Fan dashboard">
      <div className="panel panel-elevated">
        <div className="panel-heading-row">
          <div>
            <h2>Fan Experience Console</h2>
            <p>
              Multilingual navigation, accessibility assistance, and real-time crowd intelligence.
            </p>
          </div>
        </div>

        <div className="metrics-grid" aria-label="Fan KPIs">
          {fanKpis.map((kpi) => (
            <article className={`metric-card ${kpi.tone}`} key={kpi.label}>
              <p>{kpi.label}</p>
              <strong>{kpi.value}</strong>
            </article>
          ))}
        </div>

        <div className="quick-actions" aria-label="Fan quick questions">
          {fanPrompts[language].map((prompt) => (
            <button key={prompt} onClick={() => ask({ message: prompt })} type="button">
              {prompt}
            </button>
          ))}
          <button onClick={requestBrief} type="button">
            Personalized pre-match brief
          </button>
          <button onClick={requestReassurance} type="button">
            Nearby incident reassurance
          </button>
        </div>
      </div>

      <div className="panel-stack">
        <div className="panel route-planner panel-elevated">
          <h3>Crowd-aware route planner</h3>
          <label>
            Seat zone
            <select onChange={(event) => setSeatZone(event.target.value)} value={seatZone}>
              <option value="A">Zone A</option>
              <option value="B">Zone B</option>
              <option value="C">Zone C</option>
              <option value="D">Zone D</option>
            </select>
          </label>
          <label className="inline-toggle">
            <input
              checked={stepFreeOnly}
              onChange={(event) => setStepFreeOnly(event.target.checked)}
              type="checkbox"
            />
            Step-free routes only
          </label>
          <button onClick={requestRoute} type="button">
            Suggest least congested route
          </button>
          <button onClick={requestTransportation} type="button">
            Fastest way out + parking availability
          </button>
        </div>

        <aside className="panel panel-elevated" aria-label="Transit departures">
          <h3>Transit departures</h3>
          <ul className="feed-list">
            <li>
              <span>Metro Blue</span>
              <strong>6 min</strong>
            </li>
            <li>
              <span>Bus 22</span>
              <strong>4 min</strong>
            </li>
            <li>
              <span>Shuttle N1</span>
              <strong>12 min</strong>
            </li>
          </ul>
        </aside>
      </div>

      <div className="panel-stack">
        <section className="panel panel-elevated" aria-label="Lost and found matching">
          <h3>Lost and found matching</h3>
          <textarea
            onChange={(event) => setLostItemNote(event.target.value)}
            placeholder="Describe your lost item, color, and where you last saw it"
            rows={3}
            value={lostItemNote}
          />
          <button onClick={runLostItemMatch} type="button">
            Match against found-items log
          </button>
        </section>

        <section className="panel panel-elevated" aria-label="Post-incident updates">
          <h3>Post-incident reassurance</h3>
          <ul className="checklist">
            <li>Receive calm multilingual status notices for nearby incidents.</li>
            <li>Get clear guidance on route continuity and safe alternatives.</li>
            <li>Avoid uncertainty during operational disruptions.</li>
          </ul>
          <button onClick={requestReassurance} type="button">
            Generate reassurance notice
          </button>
        </section>
      </div>

      <ChatPanel
        ariaLabel="Fan assistant chat"
        loading={loading}
        messages={messages}
        onSend={(message) => ask({ message })}
        placeholder="Ask about gates, transit, accessibility, or queues"
        title="Fan chat"
      />
    </section>
  );
}
