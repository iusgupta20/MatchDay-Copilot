import { appendIncident, getDataSnapshot } from "./dataStore.js";
import { chooseLeastCongestedGate } from "./routePlanner.js";

const sessionCache = new Map();

function getCached(sessionId, key) {
  const scoped = sessionCache.get(sessionId);
  return scoped?.get(key);
}

function setCached(sessionId, key, value) {
  if (!sessionCache.has(sessionId)) {
    sessionCache.set(sessionId, new Map());
  }
  sessionCache.get(sessionId).set(key, value);
}

function detectGate(message) {
  const match = message.match(/gate\s*([a-z0-9]+)/i);
  if (!match) {
    return null;
  }
  return `Gate ${match[1].toUpperCase()}`;
}

function buildOpsSummary(snapshot) {
  const busiestGate = [...snapshot.crowdDensity].sort((a, b) => b.capacityPct - a.capacityPct)[0];
  const recentIncidents = snapshot.incidentLog.slice(-3);
  return `Ops summary: ${busiestGate.gate} at ${busiestGate.capacityPct}% capacity. Recent incidents: ${recentIncidents
    .map((incident) => `${incident.type} near ${incident.location}`)
    .join(", ")}. Recommendation: open overflow pathways and redeploy 2 volunteers.`;
}

export function createMockReply({ role, message, language, action, sessionId }) {
  const cacheKey = JSON.stringify({ role, message, language, action });
  const cached = getCached(sessionId, cacheKey);
  if (cached) {
    return { ...cached, meta: { ...cached.meta, cache: "hit" } };
  }

  const snapshot = getDataSnapshot();
  const lowerMessage = message.toLowerCase();
  let replyText = "I can help with route guidance, incidents, and operations updates.";
  let payload = undefined;

  if (role === "Fan") {
    const askedGate = detectGate(message);
    if (askedGate || lowerMessage.includes("route") || action === "route") {
      const bestGate = chooseLeastCongestedGate(snapshot.crowdDensity, askedGate ? [askedGate] : [], false);
      if (bestGate) {
        replyText = `Use ${bestGate.gate}. It is currently ${bestGate.capacityPct}% occupied and offers a faster entry route than nearby gates.`;
      }
    }
  }

  if (role === "Volunteer" && action === "logIncident") {
    const incident = appendIncident({
      type: lowerMessage.includes("medical") ? "medical" : "general",
      location: detectGate(message) || "Concourse North",
      urgency: lowerMessage.includes("urgent") ? "high" : "medium",
      suggestedAction: "Notify command center and nearby support team",
      sourceRole: role,
      note: message
    });
    payload = incident;
    replyText = `Incident logged as ${incident.id}. Suggested action: ${incident.suggestedAction}.`;
  }

  if (role === "Organizer" || action === "summary") {
    replyText = buildOpsSummary(snapshot);
  }

  if (role === "Venue Staff") {
    const anomaly = snapshot.sensors.find((sensor) => sensor.status === "anomaly");
    replyText = `Priority facility task: ${anomaly.zone} shows elevated ${anomaly.metric} usage (${anomaly.value}). Dispatch maintenance and monitor water-energy variance for 30 minutes.`;
  }

  const response = {
    reply: `[${language.toUpperCase()}] ${replyText}`,
    meta: {
      provider: "mock",
      cache: "miss"
    },
    payload
  };

  setCached(sessionId, cacheKey, response);
  return response;
}
