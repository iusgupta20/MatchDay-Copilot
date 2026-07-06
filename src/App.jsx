import { lazy, Suspense, useMemo, useState } from "react";
import { RoleSelector } from "./components/RoleSelector";
import { AppControls } from "./components/AppControls";

const FanDashboard = lazy(() => import("./pages/FanDashboard"));
const VolunteerDashboard = lazy(() => import("./pages/VolunteerDashboard"));
const OrganizerDashboard = lazy(() => import("./pages/OrganizerDashboard"));
const VenueStaffDashboard = lazy(() => import("./pages/VenueStaffDashboard"));

const ROLE_COMPONENTS = {
  Fan: FanDashboard,
  Volunteer: VolunteerDashboard,
  Organizer: OrganizerDashboard,
  "Venue Staff": VenueStaffDashboard
};

const roles = Object.keys(ROLE_COMPONENTS);

export default function App() {
  const [role, setRole] = useState("Fan");
  const [language, setLanguage] = useState("en");
  const [fontScale, setFontScale] = useState(1);
  const [accessibilityMode, setAccessibilityMode] = useState(false);

  const Dashboard = ROLE_COMPONENTS[role];
  const shellClassName = useMemo(
    () => `app-shell${accessibilityMode ? " accessibility-mode" : ""}`,
    [accessibilityMode]
  );

  return (
    <div className={shellClassName} style={{ "--font-scale": String(fontScale) }}>
      <a className="skip-link" href="#role-dashboard">
        Skip to dashboard content
      </a>
      <header className="hero-banner">
        <p className="eyebrow">FIFA World Cup 2026</p>
        <h1>MatchDay Copilot</h1>
        <p>
          A GenAI assistant for fans and operations teams to keep match-day movement, safety, and
          facilities running smoothly.
        </p>
      </header>

      <AppControls
        accessibilityMode={accessibilityMode}
        fontScale={fontScale}
        language={language}
        onAccessibilityToggle={() => setAccessibilityMode((value) => !value)}
        onFontScaleChange={setFontScale}
        onLanguageChange={setLanguage}
      />

      <RoleSelector activeRole={role} onRoleChange={setRole} roles={roles} />

      <main id="role-dashboard" tabIndex={-1}>
        <Suspense fallback={<p className="loading-state">Loading dashboard...</p>}>
          <Dashboard
            accessibilityMode={accessibilityMode}
            language={language}
            role={role}
            sessionId={`session-${role.replace(/\s+/g, "-").toLowerCase()}`}
          />
        </Suspense>
      </main>
    </div>
  );
}
