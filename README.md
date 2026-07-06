# MatchDay Copilot

MatchDay Copilot is a lightweight hackathon submission for the FIFA World Cup 2026 Smart Stadiums & Tournament Operations challenge. It delivers one web app with role-based AI experiences for:

- Fan
- Volunteer
- Organizer
- Venue Staff

## 1) Persona Approach (Multi-Role) and Why

The app uses a single entry point with a role selector so every stadium persona can access the same core AI engine, while still getting role-specific workflows.

- Fans need multilingual wayfinding, congestion-aware routes, and accessibility-friendly guidance.
- Volunteers need rapid SOP answers and fast incident reporting.
- Organizers need live situational summaries and operational recommendations.
- Venue staff need facilities prioritization and sustainability anomaly insights.

This approach keeps the code DRY in the GenAI service layer while making UI and prompts context-aware for each role.

## 2) Architecture Overview

### Frontend

- React + Vite single-page app
- Role selector at app entry
- Lazy-loaded role dashboards (`React.lazy`) to keep initial payload light
- Shared `useAssistant` hook for API calls and per-session in-memory query caching
- Debounced chat input in shared chat panel
- Accessibility controls: font scaling, accessibility mode, focus states, ARIA live regions, keyboard-first navigation

### Backend

- Node.js + Express
- Single AI endpoint: `POST /api/assistant`
- Security middleware:
  - `helmet`
  - explicit CORS allowlist from environment variable
  - global API and route-specific rate-limits
  - Zod request validation + recursive input sanitization

### GenAI Layer (Provider-Agnostic)

- Central service: `server/services/llm.js`
- Provider switch via `LLM_PROVIDER`:
  - `mock` (default, deterministic and keyless)
  - `openai`
  - `anthropic`
- Prompt construction is shared in `server/services/promptBuilder.js`
- Mock responses use the same prompt context and data-driven logic so AI behavior remains visible even without external keys

### Data Simulation (No Database)

Static seed JSON files in `data/` simulate live stadium context:

- stadium map
- gates
- seating zones
- transport schedule
- crowd-density feed
- incident log
- facilities sensor data
- restroom accessibility data

Incident logging appends to in-memory runtime state (no persistence layer).

## 3) Setup and Run

### Prerequisites

- Node.js 18+

### Install

```bash
npm install
```

### Environment

Create a local `.env` file from `.env.example` (do not commit `.env`):

```env
PORT=8787
LLM_PROVIDER=mock
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### Development

```bash
npm run dev
```

This starts both:

- Vite frontend on `http://localhost:5173`
- Express API on `http://localhost:8787`

### Tests

```bash
npm test
```

### Optional quality checks

```bash
npm run lint
npm run build
```

## 4) Mock Mode and Real Provider Keys

By default, the app runs fully in `mock` mode (`LLM_PROVIDER=mock`) and requires zero API keys.

To plug in a real provider:

1. Set `LLM_PROVIDER=openai` and provide `OPENAI_API_KEY`, or
2. Set `LLM_PROVIDER=anthropic` and provide `ANTHROPIC_API_KEY`.

Current behavior intentionally keeps a safe fallback to mock if keys are missing so demos never break.

## 5) Assumptions

- Live stadium systems are simulated using static JSON seed data.
- Incident updates are in-memory only for demo purposes.
- Mock mode is the default to guarantee deterministic, keyless operation for judges.
- The implementation prioritizes lightweight dependencies and small output footprint.

## 6) Testing Coverage Summary

- Unit tests cover prompt-building and crowd-routing logic (5+ tests).
- Integration tests cover `/api/assistant` behavior in mock mode (2+ tests, deterministic).
- `npm test` runs cleanly with no manual setup.

## 7) Security and Accessibility Notes

- See `SECURITY-NOTES.md` for route protection and secret-handling details.
- See `ACCESSIBILITY.md` for supported accessibility features and validation guidance.
