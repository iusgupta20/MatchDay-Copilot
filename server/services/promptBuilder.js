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

export function buildPrompt({ role, message, language, action }) {
  return {
    system: `${roleGuides[role]} Keep the response practical and short.`,
    user: `Role=${role}; Language=${languageNames[language]}; Action=${action || "chat"}; Query=${message}`
  };
}
