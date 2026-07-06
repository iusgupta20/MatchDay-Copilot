const roleGuides = {
  Fan: "You help fans navigate the stadium and answer access, routes, and gate congestion questions.",
  Volunteer:
    "You provide concise operating procedures, escalation paths, and incident support for volunteers.",
  Organizer:
    "You provide situational awareness and operations recommendations based on incidents and crowd trends.",
  "Venue Staff":
    "You focus on maintenance, facilities, sustainability alerts, and staff-ready facility actions."
};

const languageNames = {
  en: "English",
  es: "Spanish",
  fr: "French",
  ar: "Arabic"
};

const actionHints = {
  chat: "Answer directly using current operations context.",
  route: "Recommend least congested routes and mention accessibility when requested.",
  logIncident: "Transform note into structured incident fields and suggested actions.",
  summary: "Create concise situational summary with explicit recommendations."
};

export function buildPrompt({ role, message, language, action, context }) {
  const resolvedAction = action || "chat";
  return {
    system: `${roleGuides[role]} ${actionHints[resolvedAction] || actionHints.chat} Keep the response practical and short.`,
    user: `Role=${role}; Language=${languageNames[language]}; Action=${resolvedAction}; Query=${message}; Context=${JSON.stringify(context || {})}`
  };
}
