import { appendIncident, getDataSnapshot } from "./dataStore.js";
import { chooseLeastCongestedGate, suggestRouteForSeat } from "./routePlanner.js";

const sessionCache = new Map();

const t = {
  en: {
    route: "Recommended route",
    restroom: "Nearest accessible restroom",
    gateStatus: "Gate status",
    incidentLogged: "Incident logged",
    fallback: "I can help with routes, incidents, and operations updates."
  },
  es: {
    route: "Ruta recomendada",
    restroom: "Baño accesible más cercano",
    gateStatus: "Estado de la puerta",
    incidentLogged: "Incidente registrado",
    fallback: "Puedo ayudar con rutas, incidentes y actualizaciones operativas."
  },
  fr: {
    route: "Itinéraire recommandé",
    restroom: "Toilettes accessibles les plus proches",
    gateStatus: "Statut de la porte",
    incidentLogged: "Incident enregistré",
    fallback: "Je peux aider avec les itinéraires, incidents et opérations en direct."
  },
  ar: {
    route: "المسار الموصى به",
    restroom: "أقرب دورة مياه مهيأة",
    gateStatus: "حالة البوابة",
    incidentLogged: "تم تسجيل الحادث",
    fallback: "يمكنني المساعدة في المسارات والحوادث وتحديثات العمليات."
  }
};

function resolveText(language, key) {
  return (t[language] || t.en)[key] || t.en[key];
}

function getCached(sessionId, key) {
  return sessionCache.get(sessionId)?.get(key);
}

function setCached(sessionId, key, value) {
  if (!sessionCache.has(sessionId)) {
    sessionCache.set(sessionId, new Map());
  }
  sessionCache.get(sessionId).set(key, value);
}

function detectGate(message) {
  const match = message.match(/gate\s*([a-z0-9]+)/i);
  return match ? `Gate ${match[1].toUpperCase()}` : null;
}

function detectSeatZone(message, fallbackZone = "A") {
  const match = message.match(/zone\s*([a-d])/i) || message.match(/section\s*([a-d])/i);
  return (match?.[1] || fallbackZone).toUpperCase();
}

function buildOpsSummary(snapshot) {
  const busiestGate = [...snapshot.crowdDensity].sort((a, b) => b.capacityPct - a.capacityPct)[0];
  // The last 10 minutes window mirrors a real command-center alert horizon.
  const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
  const recent = snapshot.incidentLog.filter((incident) => Date.parse(incident.timestamp) >= tenMinutesAgo);

  const medicalCount = recent.filter((incident) => incident.type === "medical").length;
  const hotspot = recent[0]?.location || "Section B";

  return `Gate pressure: ${busiestGate.gate} at ${busiestGate.capacityPct}% capacity. Incidents in last 10 min: ${recent.length} total, ${medicalCount} medical near ${hotspot}. Recommendation: open overflow Gate D and dispatch 2 additional volunteers to ${hotspot}.`;
}

function buildTransportationAdvice({ snapshot, role, context, message }) {
  const gate = context?.gate || detectGate(message) || "Gate A";
  const needsStepFree = Boolean(context?.stepFreeOnly) || Boolean(context?.accessibilityMode);

  const bestTransit = [...snapshot.transportSchedule].sort(
    (a, b) => a.nextArrivalMin - b.nextArrivalMin
  )[0];

  const bestLot = [...snapshot.parkingLots]
    .filter((lot) => !needsStepFree || lot.accessibleSpots > 0)
    .sort((a, b) => b.availableSpots - a.availableSpots)[0];

  const roleHint =
    role === "Fan"
      ? "Use fan egress lanes and follow concourse signage"
      : "Coordinate transport flow with operations dispatch";

  return `Fastest egress from ${gate}: ${bestTransit.line} from ${bestTransit.station} in ${bestTransit.nextArrivalMin} min. Best parking availability: ${bestLot.lot} (${bestLot.availableSpots} spots, ${bestLot.walkToGateMin} min walk via ${bestLot.nearGate}). ${roleHint}.${needsStepFree ? " Step-free preference applied." : ""}`;
}

function buildPreMatchBrief(snapshot) {
  const weather = snapshot.weatherForecast;
  const busiestGate = [...snapshot.crowdDensity].sort((a, b) => b.capacityPct - a.capacityPct)[0];
  return `Pre-match brief: ${weather.condition}, ${weather.temperatureC}C and humidity ${weather.humidityPct}%. Crowd peak expected around ${weather.crowdPeak}. Recommended arrival window: ${weather.recommendedArrivalWindow}. Avoid ${busiestGate.gate} for faster entry.`;
}

function findLostItem(snapshot, query) {
  const tokens = query
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length > 2);

  const scored = snapshot.foundItems.map((item) => {
    const text = item.item.toLowerCase();
    const score = tokens.reduce((acc, token) => acc + (text.includes(token) ? 1 : 0), 0);
    return { item, score };
  });

  const best = scored.sort((a, b) => b.score - a.score)[0];
  if (!best || best.score === 0) {
    return "No close match yet. Please include item color, type, and where you last saw it.";
  }

  return `Possible match: ${best.item.item} at ${best.item.location} (logged ${new Date(best.item.time).toLocaleTimeString()}). Reference ${best.item.id}.`;
}

function buildReassurance(snapshot, context, language) {
  const zone = (context?.seatZone || "B").toUpperCase();
  const related = snapshot.incidentLog.filter((incident) => incident.location.toLowerCase().includes(zone.toLowerCase()));
  const latest = related[related.length - 1] || snapshot.incidentLog[snapshot.incidentLog.length - 1];

  const notices = {
    en: `Safety update: teams are handling an incident near ${latest.location}. Access routes remain open and monitored. Please follow steward instructions calmly.`,
    es: `Actualizacion de seguridad: los equipos atienden un incidente cerca de ${latest.location}. Las rutas permanecen abiertas y supervisadas.`,
    fr: `Mise a jour securite: les equipes gerent un incident pres de ${latest.location}. Les acces restent ouverts et surveilles.`,
    ar: `تحديث السلامة: الفرق تتعامل مع حادث قرب ${latest.location}. المسارات مفتوحة وتحت المراقبة.`
  };

  return notices[language] || notices.en;
}

function buildSustainabilitySummary(snapshot) {
  const anomalies = snapshot.sensors
    .filter((sensor) => sensor.status === "anomaly" || (sensor.deltaPct || 0) >= 20)
    .sort((a, b) => (b.deltaPct || 0) - (a.deltaPct || 0));

  if (anomalies.length === 0) {
    return {
      text: "Sustainability systems are within expected ranges. Continue baseline monitoring.",
      payload: []
    };
  }

  const top = anomalies[0];
  const actions = anomalies.slice(0, 3).map((sensor) => ({
    zone: sensor.zone,
    metric: sensor.metric,
    deltaPct: sensor.deltaPct || 0,
    action:
      sensor.metric === "water"
        ? "Inspect valves and leaks within 15 minutes"
        : sensor.metric === "energy"
          ? "Lower non-critical HVAC load and check controls"
          : "Increase sorting crew and compact pickup frequency"
  }));

  return {
    text: `Sustainability alert: ${top.zone} ${top.metric} is ${top.deltaPct}% above baseline. Prioritize targeted intervention and re-check in 20 minutes.`,
    payload: actions
  };
}

function handleFanFlow({ snapshot, message, language, action, context }) {
  const lower = message.toLowerCase();
  const requestedGate = detectGate(message);

  if (action === "transport" || lower.includes("parking") || lower.includes("fastest way out")) {
    return buildTransportationAdvice({ snapshot, role: "Fan", context, message });
  }

  if (action === "preMatchBrief") {
    return buildPreMatchBrief(snapshot);
  }

  if (action === "lostItemMatch") {
    return findLostItem(snapshot, message);
  }

  if (action === "reassurance") {
    return buildReassurance(snapshot, context, language);
  }

  if (action === "route" || lower.includes("route")) {
    const seatZone = detectSeatZone(message, context?.seatZone || "A");
    const route = suggestRouteForSeat({
      crowdDensity: snapshot.crowdDensity,
      seatingZones: snapshot.seatingZones,
      seatZone,
      requireStepFree: Boolean(context?.stepFreeOnly)
    });
    if (!route) {
      return `${resolveText(language, "route")}: no safe route found for zone ${seatZone}.`;
    }
    const origin = context?.origin?.lat && context?.origin?.lng
      ? ` From your location (${context.origin.lat}, ${context.origin.lng}),`
      : "";
    return `${resolveText(language, "route")}:${origin} ${route.route} Use ${route.gate} (${route.congestion}% capacity).`;
  }

  if (lower.includes("restroom") || lower.includes("toilet") || lower.includes("bathroom")) {
    const accessible = snapshot.restrooms.find((restroom) => restroom.accessible);
    return `${resolveText(language, "restroom")}: ${accessible.id} near ${accessible.near}.`;
  }

  if (requestedGate || lower.includes("crowded")) {
    const gate = snapshot.crowdDensity.find((entry) => entry.gate === requestedGate) ||
      chooseLeastCongestedGate(snapshot.crowdDensity, [], false);
    return `${resolveText(language, "gateStatus")}: ${gate.gate} is at ${gate.capacityPct}% occupancy.`;
  }

  return resolveText(language, "fallback");
}

function classifyIncident(message) {
  const lower = message.toLowerCase();
  if (lower.includes("medical")) {
    return { type: "medical", suggestedAction: "Dispatch medics and keep an access lane clear" };
  }
  if (lower.includes("clean") || lower.includes("spill") || lower.includes("restroom")) {
    return { type: "facilities", suggestedAction: "Dispatch cleaning crew and isolate area" };
  }
  if (lower.includes("security") || lower.includes("fight")) {
    return { type: "security", suggestedAction: "Alert security lead and monitor nearby cameras" };
  }
  return { type: "general", suggestedAction: "Notify command center and monitor crowd behavior" };
}

function handleVolunteerFlow({ message, action, language }) {
  const lower = message.toLowerCase();

  if (action === "logIncident") {
    const { type, suggestedAction } = classifyIncident(message);
    const incident = appendIncident({
      type,
      location: detectGate(message) || "Concourse North",
      urgency: lower.includes("urgent") || lower.includes("immediate") ? "high" : "medium",
      suggestedAction,
      sourceRole: "Volunteer",
      note: message
    });

    return {
      text: `${resolveText(language, "incidentLogged")}: ${incident.id}. ${incident.suggestedAction}.`,
      payload: incident
    };
  }

  if (lower.includes("medical")) {
    return {
      text: "Medical playbook: call medics channel, secure a clear lane, and stay with the fan until support arrives.",
      payload: null
    };
  }

  if (lower.includes("lost") && lower.includes("found")) {
    return {
      text: "Lost and found is at West Terrace Services Desk, Level 1. Log the item with timestamp and handoff owner.",
      payload: null
    };
  }

  return {
    text: "Use concise status updates, include location, urgency, and whether support has been dispatched.",
    payload: null
  };
}

function handleVenueFlow(snapshot, message) {
  const lower = message.toLowerCase();
  const facilitiesIncidents = snapshot.incidentLog.filter((incident) => incident.type === "facilities");
  const anomalies = snapshot.sensors.filter((sensor) => sensor.status === "anomaly");

  if (lower.includes("sustainability") || lower.includes("water") || lower.includes("energy") || lower.includes("waste")) {
    const summary = buildSustainabilitySummary(snapshot);
    return summary.text;
  }

  if (lower.includes("incident")) {
    return `Facilities incidents: ${facilitiesIncidents
      .slice(-3)
      .map((incident) => `${incident.id} at ${incident.location} (${incident.urgency})`)
      .join("; ")}.`;
  }

  return `Priority maintenance: ${anomalies
    .map((sensor) => `${sensor.zone} ${sensor.metric} usage ${sensor.value}`)
    .join(", ")}. Next: inspect flow valves and optimize cleaning cycles to lower utility peaks.`;
}

export function createMockReply({ role, message, language, action, sessionId, context }) {
  const cacheKey = JSON.stringify({ role, message, language, action, context });
  const cached = getCached(sessionId, cacheKey);
  if (cached) {
    return {
      ...cached,
      meta: {
        ...cached.meta,
        cache: "hit"
      }
    };
  }

  const snapshot = getDataSnapshot();
  let text = resolveText(language, "fallback");
  let payload = null;

  if (role === "Fan") {
    text = handleFanFlow({ snapshot, message, language, action, context: context || {} });
  } else if (role === "Volunteer") {
    const volunteerResult = handleVolunteerFlow({ message, action, language });
    text = volunteerResult.text;
    payload = volunteerResult.payload;
  } else if (role === "Organizer") {
    if (action === "transport") {
      text = buildTransportationAdvice({ snapshot, role, context: context || {}, message });
    } else {
      text = buildOpsSummary(snapshot);
    }
  } else if (role === "Venue Staff") {
    if (action === "sustainabilityScan") {
      const summary = buildSustainabilitySummary(snapshot);
      text = summary.text;
      payload = summary.payload;
    } else if (action === "transport") {
      text = buildTransportationAdvice({ snapshot, role, context: context || {}, message });
    } else {
      text = handleVenueFlow(snapshot, message);
    }
  }

  const response = {
    reply: text,
    payload,
    meta: {
      provider: "mock",
      cache: "miss"
    }
  };
  setCached(sessionId, cacheKey, response);
  return response;
}
