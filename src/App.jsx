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

function isValidUserId(value) {
  return /^[a-zA-Z0-9_-]{4,24}$/.test(value);
}

function readGuestProfile() {
  try {
    const raw = localStorage.getItem("matchday-guest-profile");
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function maskUserId(value) {
  if (!value) {
    return "Guest access";
  }
  if (value.length <= 4) {
    return `${value[0] || "*"}***`;
  }
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}

function maskCoordinate(value) {
  if (typeof value !== "number") {
    return "--";
  }
  return `${value.toFixed(2)}**`;
}

export default function App() {
  const [role, setRole] = useState("Fan");
  const [language, setLanguage] = useState("en");
  const [fontScale, setFontScale] = useState(1);
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [clock, setClock] = useState(new Date());
  const [userId, setUserId] = useState(() => localStorage.getItem("matchday-user-id") || "");
  const [guestProfile, setGuestProfile] = useState(() => readGuestProfile());
  const [loginDraft, setLoginDraft] = useState("");
  const [loginError, setLoginError] = useState("");
  const [guestError, setGuestError] = useState("");
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const Dashboard = ROLE_COMPONENTS[role];
  const shellClassName = useMemo(
    () => `app-shell${accessibilityMode ? " accessibility-mode" : ""}`,
    [accessibilityMode]
  );

  const handleLogin = (event) => {
    event.preventDefault();
    const trimmed = loginDraft.trim();
    if (!isValidUserId(trimmed)) {
      setLoginError("Use 4-24 characters: letters, numbers, _ or -");
      return;
    }
    localStorage.setItem("matchday-user-id", trimmed);
    localStorage.removeItem("matchday-guest-profile");
    setUserId(trimmed);
    setGuestProfile(null);
    setGuestError("");
    setLoginError("");
    setLoginDraft("");
  };

  const handleGuestAccess = () => {
    setGuestError("");
    if (!navigator.geolocation) {
      setGuestError("Location is not supported on this device/browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const payload = {
          lat: Number(latitude.toFixed(5)),
          lng: Number(longitude.toFixed(5)),
          accuracyM: Math.round(accuracy),
          capturedAt: new Date().toISOString()
        };

        const sessionId = `guest_${String(Math.abs(Math.round(latitude * 1000)))}_${String(Math.abs(Math.round(longitude * 1000)))}`;
        const profile = { ...payload, sessionId };

        localStorage.setItem("matchday-guest-profile", JSON.stringify(profile));
        localStorage.removeItem("matchday-user-id");
        setGuestProfile(profile);
        setUserId("");
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGuestError("Location permission is required to use the app without ID.");
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0
      }
    );
  };

  const handleSignOut = () => {
    localStorage.removeItem("matchday-user-id");
    localStorage.removeItem("matchday-guest-profile");
    setUserId("");
    setGuestProfile(null);
  };

  const activeSessionId =
    userId || guestProfile?.sessionId || `anon-${role.replace(/\s+/g, "-").toLowerCase()}`;

  if (!userId && !guestProfile) {
    return (
      <div className={shellClassName} style={{ "--font-scale": String(fontScale) }}>
        <section className="panel login-gate" aria-label="Unique ID login">
          <p className="eyebrow">MATCHDAY ACCESS</p>
          <h1>Sign in with your unique ID</h1>
          <p className="hero-copy">
            Enter your unique event ID to open role-based stadium copilots. This ID is used as your
            per-session cache identity.
          </p>
          <form className="login-form" onSubmit={handleLogin}>
            <label htmlFor="unique-id">Unique ID</label>
            <input
              id="unique-id"
              onChange={(event) => setLoginDraft(event.target.value)}
              placeholder="Example: FAN_2048"
              value={loginDraft}
            />
            {loginError ? <p className="error-text">{loginError}</p> : null}
            <button type="submit">Enter MatchDay Copilot</button>
          </form>

          <div className="login-divider" aria-hidden="true">
            <span>OR</span>
          </div>

          <button className="secondary-action" disabled={locating} onClick={handleGuestAccess} type="button">
            {locating ? "Requesting location access..." : "Use without ID (location required)"}
          </button>
          {guestError ? <p className="error-text">{guestError}</p> : null}
          <p className="login-hint">Allowed pattern: 4-24 characters, letters, numbers, _ or -.</p>
          <p className="login-hint">Without ID, location permission is mandatory for access.</p>
        </section>
      </div>
    );
  }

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

            <div className="hero-role-selector" aria-label="Role section top right">
              <RoleSelector
                activeRole={role}
                onRoleChange={setRole}
                roleDescriptions={ROLE_DESCRIPTIONS}
                roles={roles}
                compact
              />
            </div>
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

      <section className="panel session-card" aria-label="Current login identity">
        <p className="session-label">Logged in as</p>
        <p className="session-id">{maskUserId(userId)}</p>
        <p className="sensitive-note">Sensitive values are masked for safety.</p>
        {guestProfile ? (
          <dl className="guest-data">
            <dt>Latitude</dt>
            <dd>{maskCoordinate(guestProfile.lat)}</dd>
            <dt>Longitude</dt>
            <dd>{maskCoordinate(guestProfile.lng)}</dd>
            <dt>Accuracy</dt>
            <dd>{Math.max(10, guestProfile.accuracyM)}m</dd>
          </dl>
        ) : null}
        <button onClick={handleSignOut} type="button">
          {guestProfile ? "Exit guest mode" : "Switch unique ID"}
        </button>
      </section>

      <AppControls
        accessibilityMode={accessibilityMode}
        fontScale={fontScale}
        language={language}
        onAccessibilityToggle={() => setAccessibilityMode((value) => !value)}
        onFontScaleChange={setFontScale}
        onLanguageChange={setLanguage}
      />

      <main id="role-dashboard" tabIndex={-1} className="dashboard-stage">
        <Suspense fallback={<p className="loading-state">Loading dashboard...</p>}>
          <Dashboard
            accessibilityMode={accessibilityMode}
            guestProfile={guestProfile}
            language={language}
            role={role}
            sessionId={`${activeSessionId}-${role.replace(/\s+/g, "-").toLowerCase()}`}
          />
        </Suspense>
      </main>
    </div>
  );
}
