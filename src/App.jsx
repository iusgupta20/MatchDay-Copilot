import { lazy, Suspense, useEffect, useMemo, useState } from "react";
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

const ROLE_DESCRIPTIONS = {
  Fan: "Wayfinding, multilingual support, and crowd-aware routing",
  Volunteer: "Rapid SOP answers and structured incident capture",
  Organizer: "Command-center situational summaries and ops recommendations",
  "Venue Staff": "Facilities prioritization and sustainability monitoring"
};

const STATUS_TILES = [
  { label: "Active spectators", value: "71,240", trend: "+2.8%" },
  { label: "Open incidents", value: "07", trend: "stable" },
  { label: "Avg. gate wait", value: "07 min", trend: "-1.2 min" },
  { label: "Operational readiness", value: "96%", trend: "+1%" }
];

const roles = Object.keys(ROLE_COMPONENTS);

export default function App() {
  const [role, setRole] = useState("Fan");
  const [language, setLanguage] = useState("en");
  const [fontScale, setFontScale] = useState(1);
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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
        <div className="hero-grid">
          <div>
            <p className="eyebrow">FIFA WORLD CUP 2026</p>
            <h1>MatchDay Copilot</h1>
            <p className="hero-copy">
              AI-assisted command hub for fan movement, volunteer actions, live operations, and
              venue sustainability.
            </p>
            <div className="hero-tags" aria-label="System tags">
              <span>Real-time crowd view</span>
              <span>Role-aware copilots</span>
              <span>Accessible by design</span>
            </div>
          </div>

          <aside className="hero-side" aria-label="Live match snapshot">
            <p className="hero-side-label">Stadium clock</p>
            <p className="hero-time">{clock.toLocaleTimeString()}</p>
            <p className="hero-side-label">Current mode</p>
            <p className="hero-mode">{role}</p>
            <p className="hero-mode-caption">{ROLE_DESCRIPTIONS[role]}</p>
          </aside>
        </div>
      </header>

      <section className="panel status-strip" aria-label="Live operations overview">
        {STATUS_TILES.map((tile) => (
          <article className="status-tile" key={tile.label}>
            <p>{tile.label}</p>
            <strong>{tile.value}</strong>
            <span>{tile.trend}</span>
          </article>
        ))}
      </section>

      <AppControls
        accessibilityMode={accessibilityMode}
        fontScale={fontScale}
        language={language}
        onAccessibilityToggle={() => setAccessibilityMode((value) => !value)}
        onFontScaleChange={setFontScale}
        onLanguageChange={setLanguage}
      />

      <RoleSelector
        activeRole={role}
        onRoleChange={setRole}
        roleDescriptions={ROLE_DESCRIPTIONS}
        roles={roles}
      />

      <main id="role-dashboard" tabIndex={-1} className="dashboard-stage">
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
