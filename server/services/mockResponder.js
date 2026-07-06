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

function buildCongestionForecast(snapshot, context) {
  const focusGate = context?.gate || "Gate C";
  const gate = snapshot.crowdDensity.find((item) => item.gate === focusGate) || snapshot.crowdDensity[0];
  const growthPerMin = gate.gate === "Gate C" ? 1.8 : gate.gate === "Gate B" ? 1.3 : 0.9;
  const minutesToFull = Math.max(1, Math.round((100 - gate.capacityPct) / growthPerMin));
  const projected = Math.min(100, Math.round(gate.capacityPct + growthPerMin * 12));

  return {
    text: `Forecast: ${gate.gate} is projected to reach ~${projected}% in 12 minutes and full saturation in about ${minutesToFull} minutes if current inflow continues.`,
    payload: {
      gate: gate.gate,
      currentPct: gate.capacityPct,
      projected12MinPct: projected,
      minutesToFull
    }
  };
}

function buildVolunteerQueue(snapshot) {
  const recent = snapshot.incidentLog.slice(-5);
  const queue = recent.map((incident, index) => {
    const priority = incident.urgency === "high" ? "P1" : incident.type === "medical" ? "P1" : "P2";
    const reason =
      incident.type === "medical"
        ? "Medical response requires immediate lane clearing and medic escort"
        : incident.type === "facilities"
          ? "Facilities issue in active fan area can cascade into safety risk"
          : "Recent repeat reports elevate local risk level";

    return {
      rank: index + 1,
      priority,
      task: `${incident.type} support at ${incident.location}`,
      reason
    };
  });

  return {
    text: `Priority queue generated with ${queue.length} active tasks. Highest urgency items are placed first with reasons.`,
    payload: queue
  };
}

function explainRecommendation(role, action, text) {
  if (action === "predictCongestion") {
    return "This projection uses current gate occupancy and a conservative inflow trend to estimate near-future saturation.";
  }
  if (action === "volunteerQueue") {
    return "Priorities are based on incident urgency, type, and repeat-signal risk in recent activity.";
  }
  if (action === "sustainabilityScan") {
    return "Anomalies are ranked by baseline delta percentage and mapped to metric-specific intervention playbooks.";
  }
  if (action === "transport") {
    return "Transport choice balances shortest departure wait, parking availability, and accessibility constraints.";
  }
  if (role === "Fan" && action === "route") {
    return "Route recommendation minimizes gate congestion while honoring seat zone and step-free filters.";
  }
  return `Recommendation is grounded in current mock operations data and role context. Basis: ${text.slice(0, 90)}...`;
}

function inferAction(role, action, message) {
  if (action && action !== "chat") {
    return action;
  }

  const lower = message.toLowerCase();

  if (role === "Fan") {
    if (lower.includes("seat") || lower.includes("route") || lower.includes("gate")) {
      return "route";
    }
    if (lower.includes("parking") || lower.includes("metro") || lower.includes("shuttle") || lower.includes("fastest way out")) {
      return "transport";
    }
    if (lower.includes("lost") || lower.includes("wallet") || lower.includes("phone") || lower.includes("bag")) {
      return "lostItemMatch";
    }
    if (lower.includes("brief") || lower.includes("today") || lower.includes("arrival")) {
      return "preMatchBrief";
    }
    if (lower.includes("incident") || lower.includes("safe") || lower.includes("reassurance")) {
      return "reassurance";
    }
  }

  if (role === "Volunteer") {
    if (lower.includes("queue") || lower.includes("priorit")) {
      return "volunteerQueue";
    }
    if (lower.includes("log") || lower.includes("report") || lower.includes("incident")) {
      return "logIncident";
    }
  }

  if (role === "Organizer") {
    if (lower.includes("predict") || lower.includes("forecast")) {
      return "predictCongestion";
    }
    if (lower.includes("transport") || lower.includes("egress") || lower.includes("parking")) {
      return "transport";
    }
    if (lower.includes("summary") || lower.includes("status")) {
      return "summary";
    }
  }

  if (role === "Venue Staff") {
    if (lower.includes("sustainability") || lower.includes("water") || lower.includes("energy") || lower.includes("waste")) {
      return "sustainabilityScan";
    }
    if (lower.includes("transport") || lower.includes("egress")) {
      return "transport";
    }
  }

  return "chat";
}

function buildSuggestions(role, action) {
  if (role === "Fan") {
    if (action === "route") {
      return [
        "Show me a step-free route option",
        "Is my target gate crowded right now?",
        "What is the fastest way out after the match?"
      ];
    }
    if (action === "transport") {
      return [
        "Which parking lot currently has the most space?",
        "Best metro or shuttle option from my gate?",
        "Give me post-match traffic avoidance tips"
      ];
    }
    if (action === "lostItemMatch") {
      return [
        "Search lost and found for a black backpack",
        "Where is the lost and found desk?",
        "How long are found items retained?"
      ];
    }
  }

  if (role === "Volunteer") {
    if (action === "volunteerQueue") {
      return [
        "Generate queue only for medical incidents",
        "Show escalation path for top task",
        "Create shift handoff summary"
      ];
    }
    return [
      "How do I respond to a medical emergency?",
      "Where is lost and found?",
      "Generate my prioritized volunteer queue"
    ];
  }

  if (role === "Organizer") {
    if (action === "predictCongestion") {
      return [
        "Predict congestion for Gate B",
        "What staffing changes prevent overflow?",
        "Generate live ops summary now"
      ];
    }
    return [
      "Predict congestion for Gate C",
      "Suggest volunteer redeployment",
      "Best transport routing for post-match dispersal"
    ];
  }

  if (role === "Venue Staff") {
    return [
      "Run sustainability anomaly scan",
      "Show facility-related incidents",
      "Recommend highest-priority maintenance tasks"
    ];
  }

  return ["Show a live summary", "What should we do next?", "Give me detailed recommendations"];
}

function withDetail(text, role, action) {
  const opener = role === "Fan" ? "Fan guidance" : role === "Organizer" ? "Operations guidance" : "Assistant guidance";
  return `${opener}: ${text}\n\nNext best step: ${buildSuggestions(role, action)[0]}.`;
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
  const resolvedAction = action || "chat";
  const effectiveAction = inferAction(role, resolvedAction, message);

  if (role === "Fan") {
    text = handleFanFlow({ snapshot, message, language, action: effectiveAction, context: context || {} });
  } else if (role === "Volunteer") {
    if (effectiveAction === "volunteerQueue") {
      const queue = buildVolunteerQueue(snapshot);
      text = queue.text;
      payload = queue.payload;
    } else {
      const volunteerResult = handleVolunteerFlow({ message, action: effectiveAction, language });
      text = volunteerResult.text;
      payload = volunteerResult.payload;
    }
  } else if (role === "Organizer") {
    if (effectiveAction === "transport") {
      text = buildTransportationAdvice({ snapshot, role, context: context || {}, message });
    } else if (effectiveAction === "predictCongestion") {
      const forecast = buildCongestionForecast(snapshot, context || {});
      text = forecast.text;
      payload = forecast.payload;
    } else {
      text = buildOpsSummary(snapshot);
    }
  } else if (role === "Venue Staff") {
    if (effectiveAction === "sustainabilityScan") {
      const summary = buildSustainabilitySummary(snapshot);
      text = summary.text;
      payload = summary.payload;
    } else if (effectiveAction === "transport") {
      text = buildTransportationAdvice({ snapshot, role, context: context || {}, message });
    } else {
      text = handleVenueFlow(snapshot, message);
    }
  }

  const why = explainRecommendation(role, effectiveAction, text);
  const suggestions = buildSuggestions(role, effectiveAction);
  const detailedText = withDetail(text, role, effectiveAction);

  const response = {
    reply: detailedText,
    payload,
    meta: {
      provider: "mock",
      cache: "miss",
      why,
      suggestions,
      action: effectiveAction
    }
  };
  setCached(sessionId, cacheKey, response);
  return response;
}
